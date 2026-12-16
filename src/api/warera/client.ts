import { readWarEraApiKey } from "../../lib/wareraApiKey";
import { createRequestScheduler } from "./requestScheduler";

const BASE_URL = "https://api2.warera.io/trpc";
const configuredSpacing = Number(import.meta.env.VITE_WARERA_REQUEST_SPACING_MS ?? 250);
const REQUEST_SPACING_MS = Number.isFinite(configuredSpacing) ? Math.max(250, configuredSpacing) : 250;
const sharedScheduler = createRequestScheduler({ spacingMs: REQUEST_SPACING_MS });
const configuredAuthenticatedSpacing = Number(import.meta.env.VITE_WARERA_AUTH_REQUEST_SPACING_MS ?? 25);
const AUTHENTICATED_REQUEST_SPACING_MS = Number.isFinite(configuredAuthenticatedSpacing)
  ? Math.max(25, configuredAuthenticatedSpacing)
  : 25;
// WarEra allows 500 requests a minute per API key and 100 without one.
const configuredAuthenticatedBudget = Number(import.meta.env.VITE_WARERA_AUTH_MAX_REQUESTS_PER_MINUTE ?? 500);
const AUTHENTICATED_MAX_REQUESTS = Number.isFinite(configuredAuthenticatedBudget)
  ? Math.min(500, Math.max(100, Math.floor(configuredAuthenticatedBudget)))
  : 500;
const authenticatedScheduler = createRequestScheduler({
  spacingMs: AUTHENTICATED_REQUEST_SPACING_MS,
  maxRequests: AUTHENTICATED_MAX_REQUESTS,
  namespace: "authenticated",
});

type RequestScheduler = {
  schedule: (signal?: AbortSignal) => Promise<void>;
  pauseFor: (milliseconds: number) => void;
};

type WarEraRequestOptions = { signal?: AbortSignal };

export class WarEraApiError extends Error {
  status: number;
  retryAfterMs: number | null;

  constructor(status: number, message: string, retryAfterMs: number | null = null) {
    super(message);
    this.name = "WarEraApiError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export function isWarEraApiError(error: unknown): error is WarEraApiError {
  return error instanceof WarEraApiError;
}

export function isRetriableWarEraError(error: unknown) {
  if (!isWarEraApiError(error)) return false;
  return error.status === 0 || error.status >= 500;
}

export function getWarEraErrorMessage(error: unknown) {
  if (!isWarEraApiError(error)) return "Došlo je do neočekivane greške. Probaj ponovo.";
  if (error.status === 0) return "Ne mogu da se povežem sa WarEra-om. Proveri vezu i probaj ponovo.";
  if (error.status === 429) return "WarEra je privremeno ograničio broj učitavanja. Sačekaj malo i probaj ponovo.";
  if (error.status >= 500) return "WarEra trenutno ima problem sa učitavanjem podataka. Probaj ponovo za minut.";
  return error.message;
}

interface TrpcEnvelope<T> {
  result?: { data?: T };
  error?: { message?: string };
}

function retryAfterMilliseconds(response: Response) {
  const value = response.headers.get("Retry-After")?.trim();
  if (!value) return 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? 60_000 : Math.max(0, date - Date.now());
}

export function createWarEraClient({
  fetchImpl = fetch,
  scheduler = sharedScheduler,
  authenticatedScheduler: keyedScheduler = authenticatedScheduler,
  readApiKey = readWarEraApiKey,
  baseUrl = BASE_URL,
}: {
  fetchImpl?: typeof fetch;
  scheduler?: RequestScheduler;
  authenticatedScheduler?: RequestScheduler;
  readApiKey?: () => string;
  baseUrl?: string;
} = {}) {
  return async function get<T>(procedure: string, input?: Record<string, unknown>, options: WarEraRequestOptions = {}): Promise<T> {
    const url = new URL(`${baseUrl}/${procedure}`);
    if (input) url.searchParams.set("input", JSON.stringify(input));

    const apiKey = readApiKey();
    const requestScheduler = apiKey ? keyedScheduler : scheduler;
    await requestScheduler.schedule(options.signal);
    if (options.signal?.aborted) throw new DOMException("The request was canceled.", "AbortError");

    let response: Response;
    try {
      response = await fetchImpl(url.toString(), {
        headers: { Accept: "application/json", ...(apiKey ? { "x-api-key": apiKey } : {}) },
        signal: options.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new WarEraApiError(0, "Ne mogu da se povežem sa WarEra-om.");
    }

    if (!response.ok) {
      const retryAfterMs = response.status === 429 ? retryAfterMilliseconds(response) : null;
      if (retryAfterMs !== null) requestScheduler.pauseFor(retryAfterMs);
      throw new WarEraApiError(response.status, `WarEra je vratio grešku ${response.status}.`, retryAfterMs);
    }

    const payload = (await response.json()) as TrpcEnvelope<T>;
    if (payload.error) throw new WarEraApiError(500, payload.error.message ?? "WarEra je vratio nepoznatu grešku.");
    if (payload.result?.data === undefined) throw new WarEraApiError(500, "WarEra nije vratio podatke.");
    return payload.result.data;
  };
}

export const wareraGet = createWarEraClient();
