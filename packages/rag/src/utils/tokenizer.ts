import { encodingForModel, getEncoding } from "js-tiktoken";
import type { TiktokenEncoding, TiktokenModel } from "js-tiktoken";
import type { Token, Tokenizer } from "../types";

const TOKEN_REGEX = /\S+/g;

export function tokenizeWithPositions(text: string): Token[] {
  const tokens: Token[] = [];
  const regex = new RegExp(TOKEN_REGEX);
  for (let match = regex.exec(text); match !== null; match = regex.exec(text)) {
    const value = match[0];
    const start = match.index;
    tokens.push({
      value,
      start,
      end: start + value.length,
    });
  }
  return tokens;
}

export const whitespaceTokenizer: Tokenizer = {
  tokenize: tokenizeWithPositions,
  countTokens: (text: string) => tokenizeWithPositions(text).length,
};

export function createTikTokenizer(config?: {
  model?: TiktokenModel;
  encoding?: TiktokenEncoding;
}): Tokenizer {
  const encoding = (() => {
    try {
      if (config?.model) {
        return encodingForModel(config.model);
      }
      return getEncoding(config?.encoding ?? "cl100k_base");
    } catch (_error) {
      throw new Error(
        "Could not load tiktoken encoding. Please ensure 'js-tiktoken' is installed and the model/encoding is valid.",
      );
    }
  })();

  const encode = (text: string): number[] => Array.from(encoding.encode(text));
  const decode = (tokens: number[]): string => encoding.decode(tokens);
  // js-tiktoken exposes token bytes internally, though they are absent from its public typings.
  const tokenBytes = (
    encoding as unknown as {
      textMap?: Map<number, Uint8Array>;
      inverseSpecialTokens?: Record<number, Uint8Array>;
    }
  );

  const mapUtf8OffsetsToUtf16 = (text: string): number[] => {
    const byteToSource = new Array<number>(
      new TextEncoder().encode(text).length + 1,
    );
    byteToSource[0] = 0;
    let byteOffset = 0;

    for (let sourceOffset = 0; sourceOffset < text.length; ) {
      const codePoint = text.codePointAt(sourceOffset) ?? 0;
      const sourceLength = codePoint > 0xffff ? 2 : 1;
      const byteLength =
        codePoint <= 0x7f
          ? 1
          : codePoint <= 0x7ff
            ? 2
            : codePoint > 0xffff
              ? 4
              : 3;

      for (let i = 0; i < byteLength; i += 1) {
        byteToSource[byteOffset + i] = sourceOffset;
      }
      byteOffset += byteLength;
      sourceOffset += sourceLength;
      byteToSource[byteOffset] = sourceOffset;
    }

    return byteToSource;
  };

  return {
    tokenize: (text: string) => {
      const ids = encode(text);
      const tokens: Token[] = [];
      const byteToSource = mapUtf8OffsetsToUtf16(text);
      let byteOffset = 0;
      let previousEnd = 0;

      ids.forEach((id) => {
        const bytes =
          tokenBytes.textMap?.get(id) ?? tokenBytes.inverseSpecialTokens?.[id] ?? [];
        const start = Math.max(previousEnd, byteToSource[byteOffset] ?? previousEnd);
        byteOffset += bytes.length;
        const end = Math.max(start, byteToSource[byteOffset] ?? text.length);
        tokens.push({ value: decode([id]), start, end });
        previousEnd = end;
      });

      return tokens;
    },

    countTokens: (text: string) => encode(text).length,

    slicePrefixByTokens: (text: string, count: number) => {
      const ids = encode(text);
      const requestedCount = Math.min(
        Math.max(0, Math.floor(count)),
        ids.length,
      );
      const maxEnd = Math.min(ids.length, requestedCount + 4);

      for (let end = requestedCount; end <= maxEnd; end++) {
        const prefix = decode(ids.slice(0, end));

        if (text.startsWith(prefix)) {
          return prefix;
        }
      }

      return "";
    },
  };
}

export function sliceByTokenRange(
  text: string,
  tokens: Token[],
  start: number,
  end: number,
): string {
  if (!tokens.length) return "";
  const clampedStart = Math.max(0, start);
  const clampedEnd = Math.min(tokens.length - 1, end);
  const startPos = tokens[clampedStart]?.start ?? 0;
  const endPos = tokens[clampedEnd]?.end ?? text.length;
  return text.slice(startPos, endPos);
}

// Default tokenizer for chunkers (strict tiktoken-based)
export const defaultTokenizer: Tokenizer = createTikTokenizer();
