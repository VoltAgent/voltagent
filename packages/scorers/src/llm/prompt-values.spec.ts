import { safeStringify } from "@voltagent/internal/utils";
import { describe, expect, it, vi } from "vitest";
import { createMockLanguageModel, defaultMockResponse } from "../test-utils";
import { createAnswerCorrectnessScorer } from "./answer-correctness";
import { createAnswerRelevancyScorer } from "./answer-relevancy";
import { createContextPrecisionScorer } from "./context-precision";
import { createContextRecallScorer } from "./context-recall";
import { createContextRelevancyScorer } from "./context-relevancy";

const input = "Render {{answer}} with {{context}}";
const output = "Use $$x^2$$ in {{context}} and {{ground_truth}}";
const context = "Template: {{expected}} {{statement}} {{answer}}";
const expected = "Replace the match with $&";
const example = { payload: { input, output, context, expected }, params: {} };

function judge(...responses: unknown[]) {
  const generate = vi.fn();
  for (const response of responses) {
    generate.mockResolvedValueOnce({
      ...defaultMockResponse,
      content: [{ type: "text", text: safeStringify(response) }],
    });
  }
  const model = createMockLanguageModel({ doGenerate: generate });
  function expectPrompt(text: string, call = 1) {
    expect(generate).toHaveBeenNthCalledWith(
      call,
      expect.objectContaining({
        prompt: expect.arrayContaining([
          expect.objectContaining({
            role: "user",
            content: [expect.objectContaining({ text: expect.stringContaining(text) })],
          }),
        ]),
      }),
    );
  }
  return { model, expectPrompt };
}

describe("literal values in judge prompts", () => {
  it("keeps the question, answer and ground truth separate", async () => {
    const { model, expectPrompt } = judge({ TP: [output], FP: [], FN: [] });
    await createAnswerCorrectnessScorer({ model }).scorer(example);
    expectPrompt(`question: ${input}\nanswer: ${output}\nground_truth: ${expected}`);
  });

  it("preserves the answer when generating questions", async () => {
    const { model, expectPrompt } = judge({ question: input, noncommittal: 0 });
    await createAnswerRelevancyScorer({ model, options: { strictness: 1 } }).scorer(example);
    expectPrompt(`answer: ${output}\ncontext: ${context}`);
  });

  it("preserves all three context precision fields", async () => {
    const { model, expectPrompt } = judge({ reason: "useful", verdict: 1 });
    await createContextPrecisionScorer({ model }).scorer(example);
    expectPrompt(`question: ${input}\ncontext: ${context}\nanswer: ${output}`);
  });

  it("keeps context placeholders in the question", async () => {
    const { model, expectPrompt } = judge({ evaluations: [] });
    await createContextRelevancyScorer({ model }).scorer(example);
    expectPrompt(`Question: ${input}\nContext: ${context}`);
  });

  it("preserves both the ground truth and extracted statements when scoring recall", async () => {
    const statement = "The replacement is $&";
    const { model, expectPrompt } = judge(
      { statements: [statement] },
      { verdict: 1, reasoning: "supported" },
    );
    await createContextRecallScorer({ model }).scorer(example);
    expectPrompt(`Context: ${context}\nGround Truth: ${expected}`);
    expectPrompt(`Context: ${context}\n\nStatement: ${statement}`, 2);
  });
});
