import "./lib/error-capture";
import { consumeLastCapturedError } from "./lib/error-capture";
import { createErrorPageResponse } from "./lib/error-page";
import { handleGameFileRequest } from "./game-files";

type ServerEntry = {
  fetch(
    request: Request,
    env: unknown,
    context: unknown,
  ): Promise<Response> | Response;
};

type H3ErrorPayload = {
  unhandled?: unknown;
  message?: unknown;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

function isH3ErrorResponse(body: string): boolean {
  try {
    const payload = JSON.parse(body) as H3ErrorPayload;
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

function loadServerEntry(): Promise<ServerEntry> {
  return import("@tanstack/react-start/server-entry").then(function (module) {
    return (module.default ?? module) as ServerEntry;
  });
}

function getServerEntry(): Promise<ServerEntry> {
  serverEntryPromise ??= loadServerEntry();
  return serverEntryPromise;
}

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("application/json");
}

async function normalizeSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500 || !isJsonResponse(response)) {
    return response;
  }

  const body = await response.clone().text();
  if (!isH3ErrorResponse(body)) {
    return response;
  }

  console.error(
    consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`),
  );
  return createErrorPageResponse();
}

export default {
  async fetch(request: Request, env: unknown, context: unknown) {
    const url = new URL(request.url);
    const gameResponse = await handleGameFileRequest(request, url);
    if (gameResponse) {
      return gameResponse;
    }

    try {
      const serverEntry = await getServerEntry();
      const response = await serverEntry.fetch(request, env, context);
      return await normalizeSsrResponse(response);
    } catch (error) {
      console.error(error);
      return createErrorPageResponse();
    }
  },
};
