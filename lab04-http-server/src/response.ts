import type { ServerResponse } from "node:http";

export function sendJson(res: ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify(data);
  if (body === undefined) {
    throw new TypeError("Value cannot be serialized as JSON");
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Length", Buffer.byteLength(body, "utf8"));

  res.end(body);
}
