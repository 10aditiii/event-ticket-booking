import { ApiError, apiRequest } from './client';

/** Makes fetch return the given status and JSON body once. */
function mockFetchResponse(status: number, body?: unknown) {
  const response =
    body === undefined
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        });
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('calls /api + path and returns the parsed JSON', async () => {
    const fetchMock = mockFetchResponse(200, { events: [] });

    const result = await apiRequest('/events');

    expect(result).toEqual({ events: [] });
    expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.objectContaining({ method: 'GET' }));
  });

  it('sends a JSON body and the Bearer token when given', async () => {
    const fetchMock = mockFetchResponse(201, { ok: true });

    await apiRequest('/events/1/book', { method: 'POST', body: { tickets: 2 }, token: 'abc' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }));
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer abc',
    });
  });

  it('returns undefined for 204 No Content', async () => {
    mockFetchResponse(204);

    await expect(apiRequest('/events/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it("throws an ApiError carrying the server's message, status and field details", async () => {
    mockFetchResponse(400, {
      error: 'Validation failed',
      details: [{ field: 'email', message: 'Email is required' }],
    });

    const error = (await apiRequest('/auth/register').catch((caught) => caught)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Validation failed');
    expect(error.status).toBe(400);
    expect(error.details).toEqual([{ field: 'email', message: 'Email is required' }]);
  });

  it('uses a generic message when the error response is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Bad gateway', { status: 502 })));

    await expect(apiRequest('/events')).rejects.toThrow('Something went wrong (502)');
  });

  it('throws a friendly ApiError when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = (await apiRequest('/events').catch((caught) => caught)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toBe('Could not reach the server. Is the backend running?');
  });
});
