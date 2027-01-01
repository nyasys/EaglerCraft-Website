const GAME_FILES_URL =
  "https://raw.githubusercontent.com/nyasys/EaglerCraft-Website/main/GAMES/";
const LFS_BATCH_URL =
  "https://github.com/nyasys/EaglerCraft-Website.git/info/lfs/objects/batch";
const GAME_FETCH_ATTEMPTS = 2;
const MAX_LFS_POINTER_BYTES = 500;
const GAMES_PATH_PREFIX = "/GAMES/";

type GitLfsPointer = {
  oid: string;
  size: number;
};

type GitLfsBatchResponse = {
  objects?: Array<{
    actions?: {
      download?: {
        href?: string;
      };
    };
  }>;
};

function createForwardHeaders(request: Request, userAgent?: string): Headers {
  const headers = new Headers();
  const range = request.headers.get("range");

  if (userAgent) {
    headers.set("user-agent", userAgent);
  }

  if (range) {
    headers.set("range", range);
  }

  return headers;
}

function createGameHeaders(response: Response, filename: string): Headers {
  const headers = new Headers(response.headers);

  if (filename.toLowerCase().endsWith(".zip")) {
    headers.set("content-type", "application/zip");
    headers.set("content-disposition", `attachment; filename="${filename}"`);
  } else {
    headers.set("content-type", "text/html; charset=utf-8");
    headers.delete("content-security-policy");
    headers.delete("x-frame-options");
  }

  headers.set("cache-control", "public, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  return headers;
}

function parseGitLfsPointer(contents: string): GitLfsPointer | undefined {
  const pointerPattern =
    /^version https:\/\/git-lfs\.github\.com\/spec\/v1\r?\noid sha256:([a-f0-9]{64})\r?\nsize (\d+)$/;
  const match = pointerPattern.exec(contents.trim());

  if (!match) {
    return undefined;
  }

  const oid = match[1];
  const size = Number(match[2]);

  if (!oid || !Number.isSafeInteger(size)) {
    return undefined;
  }

  return { oid, size };
}

async function fetchGitLfsObject(
  pointer: GitLfsPointer,
  request: Request,
): Promise<Response> {
  const batchResponse = await fetch(LFS_BATCH_URL, {
    method: "POST",
    headers: {
      accept: "application/vnd.git-lfs+json",
      "content-type": "application/vnd.git-lfs+json",
      "user-agent": "git-lfs/3.5.0",
    },
    body: JSON.stringify({
      operation: "download",
      transfers: ["basic"],
      objects: [pointer],
    }),
  });

  if (!batchResponse.ok) {
    throw new Error(
      `LFS batch request failed with status ${batchResponse.status}`,
    );
  }

  const payload = (await batchResponse.json()) as GitLfsBatchResponse;
  const downloadUrl = payload.objects?.[0]?.actions?.download?.href;

  if (!downloadUrl) {
    throw new Error("LFS batch response did not include a download URL");
  }

  return fetch(downloadUrl, {
    method: request.method,
    headers: createForwardHeaders(request),
  });
}

function isGameRequestPath(pathname: string): boolean {
  return pathname === "/GAMES" || pathname.startsWith(GAMES_PATH_PREFIX);
}

function getGameFilename(pathname: string): string | undefined {
  if (!pathname.startsWith(GAMES_PATH_PREFIX)) {
    return undefined;
  }

  let filename: string;

  try {
    filename = decodeURIComponent(pathname.slice(GAMES_PATH_PREFIX.length));
  } catch {
    return undefined;
  }

  const isValidName = /^[A-Za-z0-9._ -]+\.(html|zip)$/i.test(filename);
  if (!isValidName || filename.includes("/") || filename.includes("\\")) {
    return undefined;
  }

  return filename;
}

async function fetchGameSource(
  request: Request,
  filename: string,
): Promise<Response> {
  const headers = createForwardHeaders(request, "EaglerCraft-Website/1.0");
  const gameUrl = `${GAME_FILES_URL}${encodeURIComponent(filename)}`;
  let lastError: unknown;

  for (let attempt = 0; attempt < GAME_FETCH_ATTEMPTS; attempt += 1) {
    try {
      return await fetch(gameUrl, {
        method: request.method,
        headers,
      });
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Game file request failed");
}

async function resolveGameFileResponse(
  response: Response,
  request: Request,
): Promise<Response> {
  if (!response.ok) {
    return response;
  }

  const contentLength = Number.parseInt(
    response.headers.get("content-length") ?? "0",
    10,
  );
  const isSmallResponse =
    contentLength > 0 && contentLength < MAX_LFS_POINTER_BYTES;
  if (!isSmallResponse) {
    return response;
  }

  const pointer = parseGitLfsPointer(await response.clone().text());
  if (!pointer) {
    return response;
  }

  if (response.body) {
    await response.body.cancel();
  }

  return fetchGitLfsObject(pointer, request);
}

async function serveGameFile(
  request: Request,
  filename: string,
): Promise<Response> {
  let response: Response;

  try {
    const sourceResponse = await fetchGameSource(request, filename);
    response = await resolveGameFileResponse(sourceResponse, request);
  } catch {
    return new Response("Game file could not be loaded.", { status: 502 });
  }

  if (response.status === 404) {
    return new Response("Game file not found.", { status: 404 });
  }

  if (!response.ok) {
    return new Response("Game file could not be loaded.", { status: 502 });
  }

  return new Response(request.method === "HEAD" ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: createGameHeaders(response, filename),
  });
}

export async function handleGameFileRequest(
  request: Request,
  url: URL,
): Promise<Response | undefined> {
  if (!isGameRequestPath(url.pathname)) {
    return undefined;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.", {
      status: 405,
      headers: { allow: "GET, HEAD" },
    });
  }

  const filename = getGameFilename(url.pathname);

  if (!filename) {
    return new Response("Game file not found.", { status: 404 });
  }

  return serveGameFile(request, filename);
}
