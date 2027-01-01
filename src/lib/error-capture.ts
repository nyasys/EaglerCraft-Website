type CapturedError = {
  error: unknown;
  at: number;
};

const MAX_ERROR_AGE_MS = 5_000;
const MAX_CAUSE_DEPTH = 5;
const MAX_DESCRIPTION_LENGTH = 8_000;

let lastCapturedError: CapturedError | undefined;

function recordError(error: unknown): void {
  lastCapturedError = { error, at: Date.now() };
}

function describeStatus(error: Error): string {
  const { status, statusCode } = error as {
    status?: unknown;
    statusCode?: unknown;
  };
  const value = status ?? statusCode;

  return typeof value === "number" ? ` (status ${value})` : "";
}

function stringifyValue(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function describeErrorFrame(error: Error, depth: number): string {
  const prefix = depth === 0 ? "" : "caused by: ";
  const description = error.stack ?? `${error.name}: ${error.message}`;

  return `${prefix}${description}${describeStatus(error)}`;
}

export function describeError(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;

  for (let depth = 0; depth < MAX_CAUSE_DEPTH && current != null; depth += 1) {
    if (!(current instanceof Error)) {
      parts.push(
        typeof current === "string" ? current : stringifyValue(current),
      );
      break;
    }

    parts.push(describeErrorFrame(current, depth));
    current = current.cause;
  }

  return parts.join("\n").slice(0, MAX_DESCRIPTION_LENGTH);
}

const originalConsoleError = console.error.bind(console);

function formatConsoleArgument(value: unknown): unknown {
  if (value instanceof Error) {
    recordError(value);
    return describeError(value);
  }

  return value;
}

console.error = function (...args: unknown[]): void {
  originalConsoleError(...args.map(formatConsoleArgument));
};

function handleWindowError(event: ErrorEvent): void {
  recordError(event.error ?? event);
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  recordError(event.reason);
}

if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("error", handleWindowError);
  globalThis.addEventListener("unhandledrejection", handleUnhandledRejection);
}

export function consumeLastCapturedError(): unknown {
  if (!lastCapturedError) {
    return undefined;
  }

  if (Date.now() - lastCapturedError.at > MAX_ERROR_AGE_MS) {
    lastCapturedError = undefined;
    return undefined;
  }

  const { error } = lastCapturedError;
  lastCapturedError = undefined;
  return error;
}
