import { createAuthClient } from "better-auth/react"

// The web app proxies /api/* to the API server, so auth calls stay same-origin.
export const authClient = createAuthClient()
