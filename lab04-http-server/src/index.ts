import { createServer } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { sendJson } from "./response.ts";
import { Router } from "./router.ts";

import { deleteUser, getUser, getUsers } from "./users.ts";

const PORT = 3000;
const HOST = "127.0.0.1";

const router = new Router();

router.register("GET", "/", ({ res }) => {
  sendJson(res, 200, {
    message: "Lab 04 HTTP Server",
  });
});

router.register("GET", "/users", getUsers);
router.register("GET", "/users/:id", getUser);
router.register("DELETE", "/users/:id", deleteUser);
router.register("GET", "/slow", async ({ res }) => {
  await sleep(3000);

  sendJson(res, 200, {
    message: "Async operation completed",
  });
});

router.register("GET", "/blocking", ({ res }) => {
  const start = performance.now();

  while (performance.now() - start < 3000) {
    // Simulate CPU-bound work
  }

  sendJson(res, 200, {
    message: "CPU operation completed",
  });
});
const server = createServer((req, res) => {
  const started = performance.now();

  res.once("finish", () => {
    const duration = performance.now() - started;

    console.log(
      req.method,
      req.url,
      res.statusCode,
      `${duration.toFixed(2)}ms`,
    );
  });

  void router.handle(req, res).catch((error) => {
    console.error(error);

    if (res.destroyed || res.writableEnded) {
      return;
    }

    if (res.headersSent) {
      res.destroy();
      return;
    }

    sendJson(res, 500, {
      error: "Internal server error",
    });
  });
});

server.on("error", (error) => {
  console.error("Server error:", error);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
