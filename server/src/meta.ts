/**
 * Identity of the service, kept in one place so the HTTP layer, the logger and
 * the tests all agree on the same name and version.
 */

export const SERVICE_NAME = "swiftcare-api";
export const SERVICE_VERSION = "1.0.0";
/** All data endpoints live under a versioned prefix so clients can pin one. */
export const API_PREFIX = "/api/v1";
