/**
 * Shared sync-validation boundary for the built-in feed parsers.
 *
 * The feed parser APIs (`toIsoDate`, ZIP/CSV/DoH parsing, …) are
 * synchronous and signal malformed upstream data by throwing; there is no
 * Promise-returning or Result-typed alternative at these call sites without
 * changing the public parser signatures. This helper delegates to the SDK's
 * `raise` boundary so the imperative `throw` lives in exactly one place.
 */

import { raise } from "@lemmaoracle/sdk";

/** Raise a validation error at a feed-parser API boundary. */
export const fail = (message: string): never => raise(message);
