export const ROLES = ["PASSENGER", "OPERATOR", "ADMIN"] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return (
    typeof value === "string" && (ROLES as readonly string[]).includes(value)
  );
}

export function isStaffRole(value: unknown): value is Exclude<Role, "PASSENGER"> {
  return value === "OPERATOR" || value === "ADMIN";
}
