"use client"

import { useCallback, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react"

import { UserAvatar } from "@/components/site/user-avatar"
import {
  isRole,
  normalizeUser,
  ROLE_LABELS,
  ROLES,
  type AdminUser,
  type Role,
} from "@/lib/users"
import { cn } from "@/lib/utils"

const ROLE_BADGE_CLASSES: Record<Role, string> = {
  PASSENGER: "border-navy/20 bg-white text-navy/70",
  OPERATOR: "border-blue/40 bg-blue/10 text-navy",
  ADMIN: "border-lime/60 bg-lime/25 text-navy",
}

function errorMessage(body: unknown, fallback: string) {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "object" &&
    body.error !== null &&
    "message" in body.error &&
    typeof body.error.message === "string"
  ) {
    return body.error.message
  }

  return fallback
}

export function UsersRolesPanel({
  initialUsers,
  initialError,
  currentUserEmail,
}: {
  initialUsers: AdminUser[]
  initialError: string | null
  currentUserEmail: string | null
}) {
  const router = useRouter()
  const [users, setUsers] = useState<AdminUser[]>(initialUsers)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(initialError)
  const [notice, setNotice] = useState<string | null>(null)

  const [newName, setNewName] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newRole, setNewRole] = useState<Role>("OPERATOR")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const loadUsers = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/admin/users", {
        headers: { accept: "application/json" },
        cache: "no-store",
      })
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(errorMessage(body, "Could not load users."))
      }

      const rows: AdminUser[] = Array.isArray(body?.data)
        ? body.data
            .map(normalizeUser)
            .filter((user: AdminUser | null): user is AdminUser => user !== null)
        : []

      setUsers(rows)
      setLoadError(null)
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load users."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  function refresh() {
    setLoading(true)
    setLoadError(null)
    void loadUsers()
  }

  function handleSaved(user: AdminUser) {
    setUsers((current) =>
      current.map((row) => (row.id === user.id ? user : row))
    )
    setNotice(`${user.name}'s role is now ${ROLE_LABELS[user.role]}.`)

    // A change to the signed-in Admin's own role invalidates this console's
    // nav and guards, so re-render the server layout with the new role.
    if (currentUserEmail && user.email === currentUserEmail) {
      router.refresh()
    }
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating) {
      return
    }

    const name = newName.trim()
    const email = newEmail.trim().toLowerCase()
    const password = newPassword

    if (name.length < 2) {
      setCreateError("Name must be at least 2 characters.")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCreateError("Enter a valid email address.")
      return
    }
    if (password.length < 8) {
      setCreateError("Password must be at least 8 characters.")
      return
    }

    setCreating(true)
    setCreateError(null)

    try {
      const response = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role: newRole,
        }),
      })
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(errorMessage(body, "Could not create user."))
      }

      const created = normalizeUser(body?.data)
      if (!created) {
        throw new Error("The server returned an unexpected response.")
      }

      setUsers((current) => [...current, created])
      setNotice(
        `Created ${created.name} (${created.email}) as ${ROLE_LABELS[created.role]}.`
      )
      setNewName("")
      setNewEmail("")
      setNewPassword("")
      setNewRole("OPERATOR")
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Could not create user."
      )
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <section
        aria-labelledby="create-user-heading"
        className="border border-navy/10 bg-white p-5 md:p-6"
      >
        <div className="flex items-center gap-2.5">
          <UserPlus className="size-4 text-blue" aria-hidden="true" />
          <h2
            id="create-user-heading"
            className="font-heading text-lg font-semibold text-navy"
          >
            Create user
          </h2>
        </div>
        <p className="mt-1 text-xs text-navy/65">
          Provision a new Passenger, Operator, or Admin account directly from
          the server.
        </p>

        <form
          onSubmit={handleCreateUser}
          noValidate
          className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_0.8fr_auto] lg:items-end"
        >
          <div>
            <label
              htmlFor="create-name"
              className="block text-xs font-medium text-navy/80"
            >
              Full name
            </label>
            <input
              id="create-name"
              type="text"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Staff Member"
              maxLength={80}
              disabled={creating}
              className="mt-1.5 h-10 w-full border border-navy/20 bg-cloud px-3 text-sm text-navy outline-none focus:border-blue focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="create-email"
              className="block text-xs font-medium text-navy/80"
            >
              Email
            </label>
            <input
              id="create-email"
              type="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              placeholder="staff@example.com"
              maxLength={254}
              disabled={creating}
              className="mt-1.5 h-10 w-full border border-navy/20 bg-cloud px-3 text-sm text-navy outline-none focus:border-blue focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="create-password"
              className="block text-xs font-medium text-navy/80"
            >
              Password
            </label>
            <input
              id="create-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Min. 8 characters"
              maxLength={128}
              disabled={creating}
              className="mt-1.5 h-10 w-full border border-navy/20 bg-cloud px-3 text-sm text-navy outline-none focus:border-blue focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="create-role"
              className="block text-xs font-medium text-navy/80"
            >
              Role
            </label>
            <select
              id="create-role"
              value={newRole}
              onChange={(event) => {
                if (isRole(event.target.value)) {
                  setNewRole(event.target.value)
                }
              }}
              disabled={creating}
              className="mt-1.5 h-10 w-full border border-navy/20 bg-white px-3 text-sm text-navy outline-none focus:border-blue"
            >
              {ROLES.map((option) => (
                <option key={option} value={option}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex h-10 items-center justify-center gap-2 bg-blue px-4 text-sm font-semibold text-white transition-colors hover:bg-blue/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="size-4" aria-hidden="true" />
            )}
            {creating ? "Creating..." : "Create user"}
          </button>
        </form>

        {createError ? (
          <p role="alert" className="mt-3 text-xs text-red-700">
            {createError}
          </p>
        ) : null}
      </section>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-navy/65">
            {loading
              ? "Loading accounts..."
              : `${users.length} account${users.length === 1 ? "" : "s"}`}
          </p>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="flex items-center gap-2 border border-navy/20 bg-white px-3 py-2 text-sm font-medium text-navy transition-colors hover:border-navy/40 hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={cn("size-4", loading && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>

        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2.5 border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{notice}</p>
          </div>
        ) : null}

        {loadError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <p>{loadError}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-2 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Try again
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto border border-navy/10 bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="sr-only">
              Railway Express accounts and their roles
            </caption>
            <thead className="border-b border-navy/10 bg-cloud/70">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase"
                >
                  User
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase"
                >
                  Current role
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase"
                >
                  Change role
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {loading ? (
                <SkeletonRows />
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-10 text-center text-navy/65"
                  >
                    {loadError
                      ? "Accounts could not be loaded."
                      : "No accounts found."}
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <UserRoleRow
                    key={`${user.id}:${user.role}`}
                    user={user}
                    isCurrentUser={user.email === currentUserEmail}
                    onSaved={handleSaved}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Admin-only area</p>
            <p className="mt-1 text-navy/70">
              Operators and passengers cannot open this page or call its API.
              The role on the signed-in account is checked on the server.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function UserRoleRow({
  user,
  isCurrentUser,
  onSaved,
}: {
  user: AdminUser
  isCurrentUser: boolean
  onSaved: (user: AdminUser) => void
}) {
  const [role, setRole] = useState<Role>(user.role)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changed = role !== user.role

  async function saveRole() {
    if (!changed || saving) {
      return
    }

    setSaving(true)
    setError(null)

    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ role }),
      })
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(errorMessage(body, "Could not update this role."))
      }

      const updated = normalizeUser(body?.data)
      if (!updated) {
        throw new Error("The server returned an unexpected response.")
      }

      onSaved(updated)
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not update this role."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr className={isCurrentUser ? "bg-cream/50" : undefined}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <UserAvatar
            tone="light"
            name={user.name}
            image={user.image}
            className="size-9"
          />
          <div className="min-w-0">
            <p className="flex items-center gap-2 truncate font-medium text-navy">
              {user.name}
              {isCurrentUser ? (
                <span className="border border-navy/20 bg-white px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.1em] text-navy/70 uppercase">
                  You
                </span>
              ) : null}
            </p>
            <p className="truncate text-xs text-navy/65">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-flex border px-2 py-1 text-[0.65rem] font-semibold tracking-[0.12em] uppercase",
            ROLE_BADGE_CLASSES[user.role]
          )}
        >
          {ROLE_LABELS[user.role]}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`role-${user.id}`} className="sr-only">
              Role for {user.name}
            </label>
            <select
              id={`role-${user.id}`}
              value={role}
              onChange={(event) => {
                if (isRole(event.target.value)) {
                  setRole(event.target.value)
                }
              }}
              disabled={saving}
              className="h-10 w-full min-w-36 border border-navy/20 bg-white px-3 text-sm text-navy outline-none transition-colors focus:border-blue focus:ring-2 focus:ring-blue/15 disabled:opacity-60"
            >
              {ROLES.map((option) => (
                <option key={option} value={option}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
            {error ? (
              <p className="mt-1.5 text-xs text-red-700" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={saveRole}
            disabled={!changed || saving}
            aria-label={`Save role for ${user.name}`}
            className="flex h-10 shrink-0 items-center gap-2 border border-navy bg-navy px-3 text-sm font-medium text-white transition-colors hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:border-navy/15 disabled:bg-navy/10 disabled:text-navy/40"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </td>
    </tr>
  )
}

function SkeletonRows() {
  return (
    <>
      {[0, 1, 2].map((row) => (
        <tr key={row} aria-hidden="true">
          <td className="px-4 py-4">
            <div className="flex items-center gap-3">
              <span className="size-9 shrink-0 animate-pulse rounded-full bg-navy/10" />
              <span className="space-y-2">
                <span className="block h-3 w-36 animate-pulse rounded-[2px] bg-navy/10" />
                <span className="block h-3 w-48 animate-pulse rounded-[2px] bg-navy/10" />
              </span>
            </div>
          </td>
          <td className="px-4 py-4">
            <span className="block h-6 w-20 animate-pulse rounded-[2px] bg-navy/10" />
          </td>
          <td className="px-4 py-4">
            <span className="block h-10 w-56 animate-pulse rounded-[2px] bg-navy/10" />
          </td>
        </tr>
      ))}
    </>
  )
}
