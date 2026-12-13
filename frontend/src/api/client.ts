export interface FieldError {
  field: string;
  message: string;
}

/** An error returned by (or while talking to) the backend API. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();

/**
 * Registers a function to call when a request that carried a login token is
 * rejected with 401, i.e. the token expired or is no longer valid.
 * Returns a function that unsubscribes.
 */
export function onUnauthorized(listener: Listener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

/** Builds request headers: JSON content type when there is a body, plus the login token. */
function buildHeaders(options: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  return headers;
}

/** Reads a JSON body, or returns undefined if the body is empty or not JSON. */
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Sends a request to the backend (all URLs start with /api) and returns the JSON reply.
 * Any failure becomes an ApiError, so pages only ever need to handle one error type.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers: buildHeaders(options),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Is the backend running?');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await readJson(response);

  if (!response.ok) {
    if (response.status === 401 && options.token) {
      unauthorizedListeners.forEach((listener) => listener());
    }
    const body = data as { error?: string; details?: FieldError[] } | undefined;
    throw new ApiError(
      response.status,
      body?.error ?? `Something went wrong (${response.status})`,
      body?.details ?? [],
    );
  }

  return data as T;
}
