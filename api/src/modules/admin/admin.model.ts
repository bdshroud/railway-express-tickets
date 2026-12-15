import type { BookingStatus } from "../booking/booking.model.ts";

export interface TopTrainSummary {
  trainId: string;
  name: string | null;
  number: string | null;
  origin: string | null;
  destination: string | null;
  confirmedBookings: number;
  confirmedTickets: number;
}

export interface TrainSummary {
  total: number;
  totalCapacity: number;
  confirmedTickets: number;
  soldOut: number;
  seatUtilizationPercent: number;
}

export interface BookingSummary {
  total: number;
  byStatus: Record<BookingStatus, number>;
  confirmedRevenue: {
    amountMinor: number;
    currency: "BDT";
  };
}

export interface RecentBookingSummary {
  days: number;
  bookings: number;
  confirmedBookings: number;
}

export interface AdminDashboardSummary {
  generatedAt: string;
  trains: TrainSummary;
  bookings: BookingSummary;
  recent: RecentBookingSummary;
  topTrains: TopTrainSummary[];
}
