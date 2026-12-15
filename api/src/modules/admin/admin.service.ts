import {
  BOOKING_STATUSES,
  type BookingStatus,
} from "../booking/booking.model.ts";
import adminRepository from "./admin.repository.ts";
import type {
  AdminDashboardSummary,
  TopTrainSummary,
} from "./admin.model.ts";

const RECENT_DAYS = 7;
const TOP_TRAINS_LIMIT = 5;

const emptyStatusCounts = (): Record<BookingStatus, number> =>
  Object.fromEntries(
    BOOKING_STATUSES.map((status) => [status, 0])
  ) as Record<BookingStatus, number>;

/** Handles a BSON Long from older documents without importing the driver. */
const toNumber = (value: unknown): number => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toNumber" in value &&
    typeof (value as { toNumber?: unknown }).toNumber === "function"
  ) {
    return (value as { toNumber: () => number }).toNumber();
  }

  return 0;
};

/**
 * Read-only staff overview derived from the authoritative trains counter and
 * the booking lifecycle. No writes, caching, or new aggregate collections.
 */
const getDashboardSummary = async (): Promise<AdminDashboardSummary> => {
  const since = new Date(
    Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000
  );

  const [statusRows, recentRows, trainTotals, topTrainRows] =
    await Promise.all([
      adminRepository.getBookingStatusRows(),
      adminRepository.getRecentBookingRows(since),
      adminRepository.getTrainTotals(),
      adminRepository.getTopTrains(TOP_TRAINS_LIMIT),
    ]);

  const byStatus = emptyStatusCounts();
  let confirmedRevenueMinor = 0;

  for (const row of statusRows) {
    byStatus[row._id] = toNumber(row.bookings);
    confirmedRevenueMinor += toNumber(row.confirmedRevenueMinor);
  }

  const recentByStatus = emptyStatusCounts();
  for (const row of recentRows) {
    recentByStatus[row._id] = toNumber(row.bookings);
  }

  const totalCapacity = toNumber(trainTotals?.totalCapacity);
  const confirmedTickets = toNumber(trainTotals?.confirmedTickets);

  const topTrains: TopTrainSummary[] = topTrainRows.map((row) => ({
    trainId: row.trainId,
    name: row.name ?? null,
    number: row.number ?? null,
    origin: row.origin ?? null,
    destination: row.destination ?? null,
    confirmedBookings: toNumber(row.confirmedBookings),
    confirmedTickets: toNumber(row.confirmedTickets),
  }));

  return {
    generatedAt: new Date().toISOString(),
    trains: {
      total: toNumber(trainTotals?.totalTrains),
      totalCapacity,
      confirmedTickets,
      soldOut: toNumber(trainTotals?.soldOutTrains),
      seatUtilizationPercent:
        totalCapacity > 0
          ? Math.round((confirmedTickets / totalCapacity) * 1000) / 10
          : 0,
    },
    bookings: {
      total: BOOKING_STATUSES.reduce(
        (sum, status) => sum + byStatus[status],
        0
      ),
      byStatus,
      confirmedRevenue: {
        amountMinor: confirmedRevenueMinor,
        currency: "BDT",
      },
    },
    recent: {
      days: RECENT_DAYS,
      bookings: BOOKING_STATUSES.reduce(
        (sum, status) => sum + recentByStatus[status],
        0
      ),
      confirmedBookings: recentByStatus.CONFIRMED,
    },
    topTrains,
  };
};

export default {
  getDashboardSummary,
};
