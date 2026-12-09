import type { ApiErrorBody } from '@multistore/shared';

/** An error response from the API, with per-field messages for validation errors. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static async fromResponse(res: Response): Promise<ApiError> {
    let body: Partial<ApiErrorBody> | null = null;
    try {
      body = (await res.json()) as Partial<ApiErrorBody>;
    } catch {
      // Not JSON, e.g. the API is down and the proxy returned an HTML error page.
    }
    if (body?.error) {
      return new ApiError(res.status, body.error.code, body.error.message, body.error.fields);
    }
    if (res.status >= 500) {
      return new ApiError(
        res.status,
        'SERVER_UNAVAILABLE',
        'The server is not responding. Please try again in a moment.',
      );
    }
    return new ApiError(res.status, 'ERROR', res.statusText || 'Request failed');
  }
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) return 'Could not reach the server. Check your connection.';
  return fallback;
}
