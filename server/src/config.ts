import { z } from "zod";

/**
 * Load a local `.env` if one is present, before anything reads the environment.
 * Node 20.12+ can do this without a dependency, and a missing file is normal —
 * the defaults below then apply. This must run before any module snapshots
 * `process.env`, which is why it lives at the top of the config module.
 */
try {
  process.loadEnvFile?.();
} catch {
  // No .env file present; environment variables and defaults are used.
}

/**
 * Every knob the service reads from the environment, parsed once at start-up.
 *
 * A mis-typed value is a boot failure with a readable message rather than a
 * mystery at request time, and nothing else in the codebase touches
 * `process.env` directly. Defaults are chosen so `node dist/index.js` runs with
 * no configuration at all.
 */

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().min(1).default("0.0.0.0"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  /** Comma-separated origins, or "*" to allow any. */
  CORS_ORIGIN: z.string().default("*"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  CACHE_ENABLED: z.enum(["true", "false"]).default("true"),
});

export type Environment = "development" | "production" | "test";

export type Config = {
  env: Environment;
  isProduction: boolean;
  port: number;
  host: string;
  logLevel: string;
  /** `true` means "reflect any origin", otherwise the explicit allow-list. */
  corsOrigins: true | string[];
  rateLimit: { max: number; windowMs: number };
  cacheEnabled: boolean;
};

export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const parsed = environmentSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration — ${details}`);
  }

  const value = parsed.data;
  const origins = value.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return {
    env: value.NODE_ENV,
    isProduction: value.NODE_ENV === "production",
    port: value.PORT,
    host: value.HOST,
    logLevel: value.LOG_LEVEL,
    corsOrigins: origins.includes("*") || origins.length === 0 ? true : origins,
    rateLimit: { max: value.RATE_LIMIT_MAX, windowMs: value.RATE_LIMIT_WINDOW_MS },
    cacheEnabled: value.CACHE_ENABLED === "true",
  };
}

/** The configuration the running process uses. */
export const config: Config = loadConfig();
