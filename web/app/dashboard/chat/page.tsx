import type { Metadata } from "next"

import { ChatPanel } from "@/components/dashboard/chat-panel"
import { DashboardPageHeader } from "@/components/dashboard/page-header"

export const metadata: Metadata = {
  title: "Chat",
}

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <DashboardPageHeader
        kicker="Assistant"
        title="Chat"
        description="Ask about trains, routes, policies, or your latest booking and payment details."
      />

      <ChatPanel />
    </div>
  )
}
