import type { getRouter } from "./router";
import type { startInstance } from "./start";
import { Route as rootRouteImport } from "./routes/__root";
import { Route as indexRouteImport } from "./routes/index";

const indexRouteOptions = {
  id: "/",
  path: "/",
  getParentRoute: function () {
    return rootRouteImport;
  },
} as unknown as Parameters<typeof indexRouteImport.update>[0];

const indexRoute = indexRouteImport.update(indexRouteOptions);

export interface FileRoutesByFullPath {
  "/": typeof indexRoute;
}

export interface FileRoutesByTo {
  "/": typeof indexRoute;
}

export interface FileRoutesById {
  __root__: typeof rootRouteImport;
  "/": typeof indexRoute;
}

export interface FileRouteTypes {
  fileRoutesByFullPath: FileRoutesByFullPath;
  fullPaths: "/";
  fileRoutesByTo: FileRoutesByTo;
  to: "/";
  id: "__root__" | "/";
  fileRoutesById: FileRoutesById;
}

export interface RootRouteChildren {
  indexRoute: typeof indexRoute;
}

declare module "@tanstack/react-router" {
  interface FileRoutesByPath {
    "/": {
      id: "/";
      path: "/";
      fullPath: "/";
      preLoaderRoute: typeof indexRouteImport;
      parentRoute: typeof rootRouteImport;
    };
  }
}

const rootRouteChildren: RootRouteChildren = {
  indexRoute: indexRoute,
};

export const routeTree = rootRouteImport
  ._addFileChildren(rootRouteChildren)
  ._addFileTypes<FileRouteTypes>();

declare module "@tanstack/react-start" {
  interface Register {
    ssr: true;
    router: Awaited<ReturnType<typeof getRouter>>;
    config: Awaited<ReturnType<typeof startInstance.getOptions>>;
  }
}
