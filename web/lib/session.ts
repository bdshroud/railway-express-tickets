import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { isRole, type Role, type SessionUser } from "@/lib/users"

const apiUrl = process.env.API_URL ?? "http://localhost:5000"

/**
 * Server-side fetch against the API that forwards the browser's Better Auth
 * cookie. Only usable from Server Components, layouts, and route handlers.
 */
export async function fetchApi(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set("accept", "application/json")

  const cookieHeader = (await cookies()).toString()
  if (cookieHeader) {
    headers.set("cookie", cookieHeader)
  }

  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  })
}

/**
 * Resolves the current session from the API with the forwarded cookie. The
 * role comes from the persisted account record, not from client state.
 */
export const getServerSession = cache(
  async (): Promise<SessionUser | null> => {
    try {
      const response = await fetchApi("/api/auth/get-session")
      if (!response.ok) {
        return null
      }

      const body = await response.json().catch(() => null)
      const user = body?.user as Record<string, unknown> | undefined

      if (
        !user ||
        typeof user.name !== "string" ||
        typeof user.email !== "string" ||
        !isRole(user.role)
      ) {
        return null
      }

      return {
        name: user.name,
        email: user.email,
        role: user.role,
        image: typeof user.image === "string" ? user.image : null,
      }
    } catch {
      return null
    }
  }
)

/**
 * The one route guard. Guests go to sign-in; signed-in users whose role is not
 * in `allowed` are sent back to `fallback`. Use it in any page or layout that
 * must not be reachable by typing the URL.
 */
export async function requireRole(
  allowed: Role[],
  fallback = "/"
): Promise<SessionUser> {
  const user = await getServerSession()

  if (!user) {
    redirect("/sign-in")
  }

  if (!allowed.includes(user.role)) {
    redirect(fallback)
  }

  return user
}
