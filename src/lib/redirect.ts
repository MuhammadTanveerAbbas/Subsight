/**
 * Only allow same-origin relative paths. Rejects protocol-relative URLs
 * (//example.com) and backslash variants browsers may treat as slashes.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null
  if (!/^\/(?!\/)[^\s\\]*$/.test(raw)) return null
  return raw
}
