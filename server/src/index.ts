import { createApp } from "./app.js";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { SERVICE_NAME } from "./meta.js";

/**
 * Process entry point: bind the configured port, and shut down cleanly when the
 * platform asks us to. A container should stop on SIGTERM without dropping
 * in-flight requests, so the listener is closed first and a short timer is the
 * backstop.
 */

const server = createApp().listen(config.port, config.host, () => {
  logger.info(
    { host: config.host, port: config.port, env: config.env },
    `${SERVICE_NAME} listening on http://${config.host}:${config.port}`,
  );
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    logger.fatal({ port: config.port }, "port is already in use");
  } else {
    logger.fatal({ err: error }, "server failed to start");
  }
  process.exit(1);
});

let closing = false;
function shutdown(signal: string): void {
  if (closing) {
    return;
  }
  closing = true;
  logger.info({ signal }, "draining connections");
  server.close(() => process.exit(0));
  // If a socket refuses to drain, stop anyway rather than hang forever.
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "unhandled promise rejection");
});
