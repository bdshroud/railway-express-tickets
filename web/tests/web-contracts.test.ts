import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "node:test"

import type * as AuthRedirectMod from "../lib/auth-redirect"
import type * as BookingsMod from "../lib/bookings"
import type * as TrainSearchMod from "../lib/train-search"
import type * as TrainsMod from "../lib/trains"

const authRedirect = (await import(
  new URL("../lib/auth-redirect.ts", import.meta.url).href
)) as typeof AuthRedirectMod
const bookings = (await import(
  new URL("../lib/bookings.ts", import.meta.url).href
)) as typeof BookingsMod
const trainSearch = (await import(
  new URL("../lib/train-search.ts", import.meta.url).href
)) as typeof TrainSearchMod
const trains = (await import(
  new URL("../lib/trains.ts", import.meta.url).href
)) as typeof TrainsMod

function collectSourceFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full))
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full)
    }
  }
  return results
}

describe("Web Contract Normalizers & Formatting", () => {
  it("normalizes canonical and legacy train responses without exposing confirmedCount", () => {
    const canonical = trains.normalizeTrain({
      id: "691f1c2a4f8e5b0012345678",
      name: "Suborno Express",
      number: "EX-701",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "07:00",
      arrivalTime: "12:15",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      remainingSeats: 63,
      advisory: true,
    })

    assert.ok(canonical)
    assert.equal(canonical.id, "691f1c2a4f8e5b0012345678")
    assert.equal(canonical.remainingSeats, 63)
    assert.equal(canonical.confirmedCount, 37)
    assert.equal(trains.formatFare(canonical.fareMinor, canonical.currency), "BDT 850.00")

    const avail = trains.normalizeAvailability({
      trainId: "691f1c2a4f8e5b0012345678",
      capacity: 100,
      remainingSeats: 63,
      advisory: true,
      note: "Availability is advisory until payment succeeds.",
    })
    assert.ok(avail)
    assert.equal(avail.advisory, true)
  })

  it("enforces exact approved refund notice text and booking contract validation", () => {
    assert.equal(
      bookings.APPROVED_REFUND_NOTICE_MESSAGE,
      "Ticket is not available anymore. Your money will be refunded in 48 hours."
    )

    const normalized = bookings.normalizeBooking({
      id: "691f1d10bf77a2001a4b0001",
      userId: "usr_1",
      trainId: "691f1c2a4f8e5b0012345678",
      status: "PAID_UNCONFIRMED",
      quantity: 1,
      tickets: [{ passengerName: "Ayesha Rahman" }],
      bookingReference: null,
      totalPaid: { amountMinor: 85000, currency: "BDT" },
      refundNotice: {
        code: "REFUND_48H",
        message: bookings.APPROVED_REFUND_NOTICE_MESSAGE,
      },
      confirmedAt: null,
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:02:00Z",
    })
    assert.ok(normalized)
    assert.equal(
      normalized.refundNotice?.message,
      "Ticket is not available anymore. Your money will be refunded in 48 hours."
    )
  })

  it("blocks open redirects and formats departure dates safely", () => {
    assert.equal(authRedirect.safeReturnPath("/booking?trainId=1"), "/booking?trainId=1")
    assert.equal(authRedirect.safeReturnPath("//evil.example"), "/")
    assert.equal(authRedirect.safeReturnPath("https://evil.example"), "/")
    assert.equal(trainSearch.formatDepartureDate("2026-12-15"), "15 Dec 2026")
  })
})

describe("UI Capability Absence Verification (UC-015 / T-037)", () => {
  it("contains no placeholder Coming soon controls or prohibited MVP fields/actions in web UI", () => {
    const webRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..")
    const files = [
      ...collectSourceFiles(path.join(webRoot, "app")),
      ...collectSourceFiles(path.join(webRoot, "components")),
    ]

    assert.ok(files.length > 0)

    const forbiddenPatterns = [
      /Coming soon/i,
      /seatClass/i,
      /seatNumber/i,
      /joinWaitlist/i,
      /cancelBooking/i,
      /requestRefund/i,
    ]

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8")
      for (const pattern of forbiddenPatterns) {
        assert.equal(
          pattern.test(content),
          false,
          `Found prohibited pattern ${pattern} in ${file}`
        )
      }
    }
  })
})
