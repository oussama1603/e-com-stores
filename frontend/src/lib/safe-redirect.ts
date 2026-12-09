/**
 * Only allows same-site paths such as "/stores/abc" as a post-login destination,
 * so a crafted ?next= link cannot send users to another website.
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  return value;
}
