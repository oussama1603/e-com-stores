/** An error with an HTTP status that the error handler turns into a JSON response. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string = defaultCode(status),
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  static badRequest(message = 'Bad request', fields?: Record<string, string[]>) {
    return new HttpError(400, message, 'BAD_REQUEST', fields);
  }

  static unauthorized(message = 'You need to sign in') {
    return new HttpError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message = 'You do not have access to this resource') {
    return new HttpError(403, message, 'FORBIDDEN');
  }

  static notFound(message = 'Not found') {
    return new HttpError(404, message, 'NOT_FOUND');
  }

  static conflict(message: string, fields?: Record<string, string[]>) {
    return new HttpError(409, message, 'CONFLICT', fields);
  }
}

function defaultCode(status: number): string {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 413:
      return 'PAYLOAD_TOO_LARGE';
    case 429:
      return 'TOO_MANY_REQUESTS';
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'ERROR';
  }
}
