import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError, errorMessage } from './api-error';

/**
 * Shows API validation errors on the matching form fields. Returns a message for
 * a form-level alert when the error is not tied to a known field, or null.
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly Path<T>[],
): string | null {
  if (error instanceof ApiError && error.fields) {
    let matched = false;
    for (const [field, messages] of Object.entries(error.fields)) {
      if ((knownFields as readonly string[]).includes(field) && messages[0]) {
        setError(
          field as Path<T>,
          { type: 'server', message: messages[0] },
          { shouldFocus: !matched },
        );
        matched = true;
      }
    }
    if (matched) return null;
  }
  return errorMessage(error);
}
