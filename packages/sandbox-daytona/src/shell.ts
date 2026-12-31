const SAFE_SHELL_ARG = /^[A-Za-z0-9_./:@+=-]+$/;

const escapeShellArg = (value: string): string => {
  if (value.length === 0) {
    return "''";
  }
  if (SAFE_SHELL_ARG.test(value)) {
    return value;
  }
  return `'${value.replace(/'/g, "'\\''")}'`;
};

export const buildCommandLine = (command: string, args?: string[]): string => {
  if (!args || args.length === 0) {
    return command;
  }
  return [command, ...args].map(escapeShellArg).join(" ");
};

export const normalizeEnv = (env?: Record<string, string | undefined>): Record<string, string> => {
  const result: Record<string, string> = {};
  if (!env) {
    return result;
  }
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || value === null) {
      continue;
    }
    result[key] = String(value);
  }
  return result;
};
