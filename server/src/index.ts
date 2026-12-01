import { createApp, SERVICE_NAME, SERVICE_VERSION } from "./app.js";

/**
 * Process entry point: bind the port, and shut down cleanly when the platform
 * asks us to. A container should stop on SIGTERM without dropping in-flight
 * requests, so the listener is closed first and a short timer is the backstop.
 */

// Node 20.12+ can read a .env file without a dependency; absence is fine.
try {
  process.loadEnvFile?.();
} catch {
  // No .env file — the defaults below apply.
}

const PORT = Number.parseInt(process.env.PORT ?? "4000", 10);
const HOST = process.env.HOST ?? "0.0.0.0";

const server = createApp().listen(PORT, HOST, () => {
  console.log(`[${SERVICE_NAME}] v${SERVICE_VERSION} listening on http://${HOST}:${PORT}`);
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`[${SERVICE_NAME}] port ${PORT} is already in use`);
  } else {
    console.error(`[${SERVICE_NAME}] failed to start:`, error.message);
  }
  process.exit(1);
});

let closing = false;
function shutdown(signal: string): void {
  if (closing) {
    return;
  }
  closing = true;
  console.log(`[${SERVICE_NAME}] ${signal} received — draining connections`);
  server.close(() => process.exit(0));
  // If a socket refuses to drain, stop anyway rather than hang forever.
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
