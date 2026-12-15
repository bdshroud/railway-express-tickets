import {
  bookingsCollection,
  type BookingStatus,
} from "../booking/booking.model.ts";
import { trainCollection } from "../train/train.model.ts";

export interface BookingStatusRow {
  _id: BookingStatus;
  bookings: number;
  confirmedRevenueMinor: number;
}

export interface RecentBookingRow {
  _id: BookingStatus;
  bookings: number;
}

export interface TrainTotalsRow {
  totalTrains: number;
  totalCapacity: number;
  confirmedTickets: number;
  soldOutTrains: number;
}

export interface TopTrainRow {
  trainId: string;
  name?: string;
  number?: string;
  origin?: string;
  destination?: string;
  confirmedBookings: number;
  confirmedTickets: number;
}

const getBookingStatusRows = (): Promise<BookingStatusRow[]> =>
  bookingsCollection
    .aggregate<BookingStatusRow>([
      {
        $group: {
          _id: "$status",
          bookings: { $sum: 1 },
          confirmedRevenueMinor: {
            $sum: {
              $cond: [
                { $eq: ["$status", "CONFIRMED"] },
                { $ifNull: ["$totalPaid.amountMinor", 0] },
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray();

const getRecentBookingRows = (since: Date): Promise<RecentBookingRow[]> =>
  bookingsCollection
    .aggregate<RecentBookingRow>([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: "$status",
          bookings: { $sum: 1 },
        },
      },
    ])
    .toArray();

const getTrainTotals = async (): Promise<TrainTotalsRow | null> => {
  const rows = await trainCollection
    .aggregate<TrainTotalsRow>([
      {
        $group: {
          _id: null,
          totalTrains: { $sum: 1 },
          totalCapacity: { $sum: "$capacity" },
          confirmedTickets: { $sum: "$confirmedCount" },
          soldOutTrains: {
            $sum: {
              $cond: [{ $gte: ["$confirmedCount", "$capacity"] }, 1, 0],
            },
          },
        },
      },
      { $project: { _id: 0 } },
    ])
    .toArray();

  return rows[0] ?? null;
};

const getTopTrains = (limit: number): Promise<TopTrainRow[]> =>
  bookingsCollection
    .aggregate<TopTrainRow>([
      { $match: { status: "CONFIRMED" } },
      {
        $group: {
          // Current trains._id is a string while bookings.trainId is an
          // ObjectId, so the group key is converted before the lookup.
          _id: { $toString: "$trainId" },
          confirmedBookings: { $sum: 1 },
          confirmedTickets: { $sum: "$quantity" },
        },
      },
      { $sort: { confirmedTickets: -1, confirmedBookings: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "trains",
          localField: "_id",
          foreignField: "_id",
          as: "train",
        },
      },
      { $unwind: { path: "$train", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          trainId: "$_id",
          name: "$train.name",
          number: "$train.number",
          origin: "$train.origin",
          destination: "$train.destination",
          confirmedBookings: 1,
          confirmedTickets: 1,
        },
      },
    ])
    .toArray();

export default {
  getBookingStatusRows,
  getRecentBookingRows,
  getTrainTotals,
  getTopTrains,
};
