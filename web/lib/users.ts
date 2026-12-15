export const ROLES = ["PASSENGER", "OPERATOR", "ADMIN"] as const

export type Role = (typeof ROLES)[number]

export type AdminUser = {
  id: string
  name: string
  email: string
  role: Role
  image: string | null
}

export type SessionUser = {
  name: string
  email: string
  role: Role
  image: string | null
}

export const ROLE_LABELS: Record<Role, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

export function isRole(value: unknown): value is Role {
  return (
    typeof value === "string" && (ROLES as readonly string[]).includes(value)
  )
}

export function isStaffRole(value: unknown): value is "OPERATOR" | "ADMIN" {
  return value === "OPERATOR" || value === "ADMIN"
}

export function normalizeUser(value: unknown): AdminUser | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const user = value as Record<string, unknown>

  if (
    typeof user.id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    !isRole(user.role)
  ) {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    image: typeof user.image === "string" ? user.image : null,
  }
}
