import type { Metadata } from "next"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = {
  title: {
    default: "Dashboard — Railway Express",
    template: "%s — Railway Express",
  },
  description: "Your Railway Express dashboard.",
}

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // UC-014: every signed-in account gets its own dashboard area. Each page
  // and navigation item enforces the role that may use it.
  const user = await requireRole(["PASSENGER", "OPERATOR", "ADMIN"])

  return <DashboardShell user={user}>{children}</DashboardShell>
}
