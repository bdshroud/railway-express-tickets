"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Ticket,
  TrainFront,
  Users,
  X,
} from "lucide-react"

import { UserAvatar } from "@/components/site/user-avatar"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import { ROLE_LABELS, type Role, type SessionUser } from "@/lib/users"

// Every dashboard link lists the roles that may see it.
const sections: {
  label: string
  items: {
    href: string
    label: string
    icon: typeof LayoutDashboard
    roles: Role[]
  }[]
}[] = [
  {
    label: "Workspace",
    items: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        roles: ["PASSENGER", "OPERATOR", "ADMIN"],
      },
      {
        href: "/dashboard/chat",
        label: "Chat",
        icon: MessageSquare,
        roles: ["PASSENGER", "OPERATOR", "ADMIN"],
      },
    ],
  },
  {
    label: "Your travel",
    items: [
      {
        href: "/dashboard/my-bookings",
        label: "My bookings",
        icon: Ticket,
        roles: ["PASSENGER"],
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        href: "/dashboard/bookings",
        label: "Bookings",
        icon: Ticket,
        roles: ["OPERATOR", "ADMIN"],
      },
      {
        href: "/dashboard/trains",
        label: "Trains",
        icon: TrainFront,
        roles: ["OPERATOR", "ADMIN"],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        href: "/dashboard/users",
        label: "Users & roles",
        icon: Users,
        roles: ["ADMIN"],
      },
    ],
  },
]

function isActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardShell({
  children,
  user,
}: {
  children: React.ReactNode
  user: SessionUser
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  // Each link is shown only to the roles listed on it.
  const visibleSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => item.roles.includes(user.role)),
    }))
    .filter((section) => section.items.length > 0)

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [menuOpen])

  async function handleSignOut() {
    if (signingOut) {
      return
    }

    setSigningOut(true)
    try {
      await authClient.signOut()
      setMenuOpen(false)
      router.replace("/")
      router.refresh()
    } catch {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-cloud text-navy">
      {menuOpen ? (
        <button
          type="button"
          aria-label="Close dashboard menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-navy/60 lg:hidden"
        />
      ) : null}

      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-navy text-white transition-transform duration-200 lg:translate-x-0",
          menuOpen
            ? "visible translate-x-0"
            : "invisible -translate-x-full lg:visible"
        )}
      >
        <div className="flex h-18 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            <span className="relative grid size-9 shrink-0 place-items-center rounded-[2px] bg-white text-navy">
              <TrainFront
                className="size-5"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className="absolute -right-1 -bottom-1 size-2 bg-lime"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-heading text-base leading-tight font-bold tracking-tight">
                Railway Express
              </span>
              <span className="block truncate text-[0.7rem] text-white/65">
                {user.role === "PASSENGER"
                  ? "Passenger account"
                  : "Staff console"}
              </span>
            </span>
          </Link>

          <button
            type="button"
            aria-label="Close dashboard menu"
            onClick={() => setMenuOpen(false)}
            className="grid size-9 shrink-0 place-items-center border border-white/25 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime lg:hidden"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Dashboard"
          className="flex-1 overflow-y-auto px-3 py-6"
        >
          {visibleSections.map((section) => (
            <div key={section.label} className="mb-6 last:mb-0">
              <p className="px-3 text-[0.65rem] font-semibold tracking-[0.18em] text-white/60 uppercase">
                {section.label}
              </p>
              <ul className="mt-2 space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const active = isActive(pathname, item.href)

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime",
                          active
                            ? "border-lime bg-white/10 text-white"
                            : "border-transparent text-white/65 hover:bg-white/5 hover:text-white"
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={user.name}
              image={user.image}
              className="size-10"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-white/65">{user.email}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="border border-lime/40 bg-lime/10 px-2 py-1 text-[0.65rem] font-semibold tracking-[0.12em] text-lime uppercase">
              {ROLE_LABELS[user.role]}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex items-center gap-1.5 border border-white/25 px-2.5 py-1.5 text-xs font-medium text-white/80 transition-colors hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-navy/10 bg-cloud/95 px-5 backdrop-blur lg:hidden">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <span className="relative grid size-8 place-items-center rounded-[2px] bg-navy text-white">
              <TrainFront
                className="size-4"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 size-1.5 bg-lime"
              />
            </span>
            <span className="font-heading text-base font-bold tracking-tight">
              Railway Express
            </span>
          </Link>

          <button
            type="button"
            aria-label="Open dashboard menu"
            aria-expanded={menuOpen}
            aria-controls="dashboard-sidebar"
            onClick={() => setMenuOpen(true)}
            className="grid size-10 shrink-0 place-items-center border border-navy/20 text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </header>

        <main id="main-content" className="px-5 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
