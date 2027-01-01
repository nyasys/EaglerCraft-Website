import {
  createStart,
  createCsrfMiddleware,
  createMiddleware,
} from "@tanstack/react-start";
import { createErrorPageResponse } from "./lib/error-page";

function isHttpError(error: unknown): boolean {
  return error !== null && typeof error === "object" && "statusCode" in error;
}

const csrfMiddleware = createCsrfMiddleware({
  filter: function (context) {
    return context.handlerType === "serverFn";
  },
});

const errorMiddleware = createMiddleware().server(async function ({ next }) {
  try {
    return await next();
  } catch (error) {
    if (isHttpError(error)) {
      throw error;
    }

    console.error(error);
    return createErrorPageResponse();
  }
});

export const startInstance = createStart(function () {
  return {
    requestMiddleware: [errorMiddleware, csrfMiddleware],
  };
});
