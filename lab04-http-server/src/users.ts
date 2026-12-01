import { sendJson } from "./response.ts";
import type { RequestContext } from "./router.ts";

interface User {
  id: string;
  name: string;
}

const users: User[] = [
  { id: "1", name: "Alice" },
  { id: "2", name: "Bob" },
  { id: "3", name: "Charlie" },
];

function positiveInteger(raw: string | null, fallback: number): number | null {
  if (raw === null) return fallback;

  if (!/^[1-9]\d*$/.test(raw)) return null;

  const number = Number(raw);

  return Number.isSafeInteger(number) ? number : null;
}

export function getUsers({ res, url }: RequestContext): void {
  const page = positiveInteger(url.searchParams.get("page"), 1);

  const limit = positiveInteger(url.searchParams.get("limit"), 10);

  if (page === null || limit === null || limit > 100) {
    return sendJson(res, 400, {
      error: "Invalid pagination parameters",
    });
  }

  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    return sendJson(res, 400, {
      error: "Pagination offset is too large",
    });
  }

  sendJson(res, 200, {
    data: users.slice(offset, offset + limit),
    pagination: {
      page,
      limit,
      total: users.length,
    },
  });
}

export function getUser({ res, params }: RequestContext): void {
  const user = users.find((user) => user.id === params.id);

  if (!user) {
    return sendJson(res, 404, {
      error: "User not found",
    });
  }

  sendJson(res, 200, user);
}

export function deleteUser({ res, params }: RequestContext): void {
  const index = users.findIndex((user) => user.id === params.id);

  if (index === -1) {
    return sendJson(res, 404, {
      error: "User not found",
    });
  }

  users.splice(index, 1);

  res.statusCode = 204;
  res.end();
}
