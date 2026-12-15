type AuthPage = "/sign-in" | "/sign-up"

/**
 * Keeps a same-origin return path through the sign-in/sign-up toggle.
 * Anything else falls back to the home page.
 */
export function safeReturnPath(
  value: string | string[] | undefined,
  fallback = "/"
) {
  const path = Array.isArray(value) ? value[0] : value

  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.startsWith("/\\") ||
    /[\u0000-\u001F]/.test(path)
  ) {
    return fallback
  }

  return path
}

export function authPathWithReturn(path: AuthPage, returnTo?: string) {
  return returnTo ? `${path}?redirect=${encodeURIComponent(returnTo)}` : path
}
