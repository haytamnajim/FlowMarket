/**
 * JSON access gating. No raw JSON, no secrets.
 *
 * Copying n8n JSON is NOT free. A user must first request access; only an
 * approved user may fetch SANITIZED JSON from the server API. Raw
 * private/n8n-json is never served and never shipped to the client.
 */

export const JSON_ACCESS_REQUEST_PATH = "/json-access";

export const JSON_ACCESS = {
  /** Shown when the user has not (yet) been approved. */
  requestLabel: "Demander l'accès",
  /** Shown only after server-side approval. */
  copyLabel: "Copier le JSON",
  requestPath: JSON_ACCESS_REQUEST_PATH,
} as const;

export interface JsonAccessRequestInput {
  slug?: string;
  workflowId?: string;
  name?: string;
  email?: string;
  company?: string;
  reason?: string;
}

/** Build the access-request URL, preserving workflow context. */
export function jsonAccessRequestHref(slug?: string): string {
  if (!slug) return JSON_ACCESS_REQUEST_PATH;
  return `${JSON_ACCESS_REQUEST_PATH}?slug=${encodeURIComponent(slug)}`;
}

/** Server API path for sanitized JSON (only usable after approval). */
export function workflowJsonApiPath(slug: string): string {
  return `/api/workflows/${encodeURIComponent(slug)}/json`;
}
