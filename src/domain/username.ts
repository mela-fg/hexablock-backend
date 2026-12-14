export const usernamePattern = /^[A-Za-z0-9_]{3,20}$/;

export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return usernamePattern.test(trimmed) ? trimmed.toLowerCase() : null;
}
