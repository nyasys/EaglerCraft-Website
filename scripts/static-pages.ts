import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

type NextFunction = {
  (): void;
};

const pageTitles: Record<string, string> = {
  "/pages/account/login.html": "Login",
  "/pages/account/profile.html": "Profile",
  "/pages/account/retrievename.html": "Retrieve Username",
  "/pages/account/sendemailverification.html": "Verify Email",
  "/pages/game/index.html": "Game",
  "/pages/game/howtoplay.html": "How To Play",
  "/pages/info/brand.html": "Brand and Asset Guidelines",
  "/pages/info/community-credits.html": "Community and Credits",
  "/pages/info/demo.html": "Demo",
  "/pages/info/terms.html": "Terms Of Use",
};

function createHeader(): string {
  return `<header>
    <div class="site-header-inner page-shell-layout">
      <a class="site-logo" href="/">EaglerCraft</a>
      <ul class="site-menu">
        <li><a href="/">Home</a></li>
        <li>
          <a href="/pages/game/index.html">Game</a>
          <ul>
            <li><a href="/pages/game/index.html">What Is EaglerCraft?</a></li>
            <li><a href="/pages/game/howtoplay.html">Getting Started</a></li>
            <li><a href="/pages/info/community-credits.html">Community &amp; Credits</a></li>
          </ul>
        </li>
        <li><a href="/pages/info/community-credits.html">Community</a></li>
        <li><a href="/pages/account/profile.html">Profile</a></li>
      </ul>
      <div class="site-account">
        <span class="logged-out"><a href="/pages/account/login.html">Log In</a></span>
      </div>
    </div>
  </header>`;
}

function createFooter(): string {
  return `<footer>
    EaglerCraft &copy; 2020-2026. Original project contributions are open source and free to use;
    third-party materials remain under their owners' terms. &mdash;
    <a href="/pages/info/terms.html">Terms Of Use</a>
  </footer>`;
}

function getPageName(pathname: string): string {
  const name = path.basename(pathname, ".html");
  return name === "index" ? path.basename(path.dirname(pathname)) : name;
}

export function renderStaticPage(fragment: string, pathname: string): string {
  const title = pageTitles[pathname] ?? "EaglerCraft";
  const profileRedirect =
    pathname === "/pages/account/profile.html"
      ? '<meta http-equiv="refresh" content="0; url=/pages/account/login.html">'
      : "";

  return `<!doctype html>
<html lang="en" class="no-js">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    ${profileRedirect}
    <link rel="shortcut icon" href="/assets/images/favicon.png">
    <link rel="stylesheet" href="/assets/css/style.css">
    <link rel="stylesheet" media="handheld" href="/assets/css/handheld.css">
  </head>
  <body>
    <div class="site-shell">
      ${createHeader()}
      <main class="site-main page-shell-layout page-${getPageName(pathname)}">
        ${fragment}
      </main>
    </div>
    ${createFooter()}
  </body>
</html>`;
}

export function findStaticPageFragment(
  publicDirectory: string,
  pathname: string,
): string | undefined {
  const sourcePath = path.join(publicDirectory, pathname.replace(/^\//, ""));
  if (!fs.existsSync(sourcePath)) {
    return undefined;
  }

  return fs.readFileSync(sourcePath, "utf8");
}

export function createStaticPageMiddleware(publicDirectory: string) {
  return function handleStaticPage(
    request: IncomingMessage,
    response: ServerResponse,
    next: NextFunction,
  ): void {
    const pathname = request.url?.split("?")[0];
    if (!pathname?.startsWith("/pages/") || !pathname.endsWith(".html")) {
      next();
      return;
    }

    const fragment = findStaticPageFragment(publicDirectory, pathname);
    if (fragment === undefined) {
      next();
      return;
    }

    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(renderStaticPage(fragment, pathname));
  };
}

export function writeStaticPages(
  publicDirectory: string,
  clientDirectory: string,
): void {
  const pageDirectory = path.join(publicDirectory, "pages");

  for (const sourceFile of walkHtmlFiles(pageDirectory)) {
    const pathname = `/${path.relative(publicDirectory, sourceFile).replaceAll("\\", "/")}`;
    const fragment = fs.readFileSync(sourceFile, "utf8");
    const outputFile = path.join(clientDirectory, pathname.replace(/^\//, ""));
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, renderStaticPage(fragment, pathname));
  }
}

function walkHtmlFiles(directory: string): string[] {
  const files: string[] = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkHtmlFiles(entryPath));
      continue;
    }
    if (entry.name.endsWith(".html")) {
      files.push(entryPath);
    }
  }

  return files;
}
