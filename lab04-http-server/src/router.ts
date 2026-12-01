import type { IncomingMessage, ServerResponse } from "node:http";
import { sendJson } from "./response.ts";

export type Params = Record<string, string>;

export function matchPath(pattern: string, pathname: string): Params | null {
  const expected = pattern.split("/");
  const actual = pathname.split("/");
  if (expected.length !== actual.length) {
    return null;
  }
  const params: Params = Object.create(null);
  for (let i = 0; i < expected.length; i++) {
    const segment = expected[i];
    const value = actual[i];
    if (segment.startsWith(":")) {
      if (!value) return null;
      params[segment.slice(1)] = decodeURIComponent(value);
    } else if (segment !== value) {
      return null;
    }
  }
  return params;
}

export interface RequestContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  params: Params;
}
export type Handler = (ctx: RequestContext) => void | Promise<void>;

interface Route {
  method: string;
  pattern: string;
  handler: Handler;
}

export class Router {
  private readonly routes: Route[] = [];

  register(method: string, pattern: string, handler: Handler): void {
    this.routes.push({
      method: method.toUpperCase(),
      pattern,
      handler,
    });
  }

  async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const target = req.url ?? "";

    if (!target.startsWith("/") || target.startsWith("//")) {
      return sendJson(res, 400, {
        error: "Invalid request target",
      });
    }

    const url = new URL(target, "http://localhost");

    const allowed = new Set<string>();

    for (const route of this.routes) {
      let params: Params | null;

      try {
        params = matchPath(route.pattern, url.pathname);
      } catch (error) {
        if (error instanceof URIError) {
          return sendJson(res, 400, {
            error: "Invalid URL encoding",
          });
        }

        throw error;
      }

      if (params === null) continue;

      allowed.add(route.method);

      if (route.method !== req.method) continue;

      await route.handler({
        req,
        res,
        url,
        params,
      });

      return;
    }

    if (allowed.size > 0) {
      res.setHeader("Allow", [...allowed].join(", "));

      return sendJson(res, 405, {
        error: "Method not allowed",
      });
    }

    sendJson(res, 404, {
      error: "Route not found",
    });
  }
}
