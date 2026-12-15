"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { Loader2, Send, Sparkles, User } from "lucide-react"

import { cn } from "@/lib/utils"
import { ChatMarkdown } from "./chat-markdown"

type Message = {
  id: number
  role: "user" | "assistant"
  content: string
}

const WELCOME: Message = {
  id: 1,
  role: "assistant",
  content:
    "Hi! Ask me about trains, routes, schedules, or your bookings.",
}

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([WELCOME])
  const [input, setInput] = useState("")
  const [pending, setPending] = useState(false)
  const nextId = useRef(2)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, pending])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()

    if (!content || pending) {
      return
    }

    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", content },
    ])
    setInput("")
    setPending(true)

    try {
      const response = await fetch("/api/v1/chats/general", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ message: content }),
      })
      const body = await response.json().catch(() => null)
      const reply =
        response.ok && typeof body?.message === "string"
          ? body.message
          : response.status === 401
            ? "Your session has expired. Please sign in again."
            : "Sorry, I couldn't get a reply. Please try again."

      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "assistant", content: reply },
      ])
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          content: "Could not reach the server. Please try again.",
        },
      ])
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mt-6 flex h-[calc(100vh-17rem)] min-h-[26rem] flex-col border border-navy/10 bg-white">
      <div
        className="flex-1 space-y-4 overflow-y-auto p-4 md:p-5"
        aria-live="polite"
      >
        {messages.map((message) => {
          const isUser = message.role === "user"

          return (
            <div
              key={message.id}
              className={cn("flex gap-3", isUser && "flex-row-reverse")}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center",
                  isUser ? "bg-cloud text-navy" : "bg-navy text-lime"
                )}
                aria-hidden="true"
              >
                {isUser ? (
                  <User className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )}
              </span>
              <div
                className={cn(
                  "max-w-[85%] px-3 py-2 text-sm leading-6",
                  isUser
                    ? "bg-navy whitespace-pre-wrap text-white"
                    : "bg-cloud text-navy"
                )}
              >
                {isUser ? (
                  message.content
                ) : (
                  <ChatMarkdown content={message.content} />
                )}
              </div>
            </div>
          )
        })}
        {pending ? (
          <div className="flex gap-3">
            <span
              className="grid size-8 shrink-0 place-items-center bg-navy text-lime"
              aria-hidden="true"
            >
              <Sparkles className="size-4" />
            </span>
            <span
              role="status"
              className="flex items-center gap-1.5 bg-cloud px-3 py-3"
            >
              <span className="sr-only">Assistant is typing</span>
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  style={{ animationDelay: `${index * 150}ms` }}
                  className="size-1.5 animate-bounce bg-navy/40"
                />
              ))}
            </span>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t border-navy/10 p-3"
      >
        <label htmlFor="chat-message" className="sr-only">
          Message
        </label>
        <input
          id="chat-message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about trains, routes, or bookings..."
          autoComplete="off"
          disabled={pending}
          className="min-w-0 flex-1 border border-navy/15 bg-cloud px-3 py-2.5 text-sm text-navy placeholder:text-navy/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!input.trim() || pending}
          aria-label="Send message"
          className="grid size-10 shrink-0 place-items-center bg-navy text-white transition-colors hover:bg-navy/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
        </button>
      </form>
    </div>
  )
}
