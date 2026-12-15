import type { Train } from "./train.model.ts";

export interface PublicTrainSummary {
  id: string;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  remainingSeats: number;
  advisory: true;
}

export interface PublicTrainDetail extends PublicTrainSummary {
  createdAt: string;
  updatedAt: string;
}

/**
 * Public catalog summary projection. Never exposes `createdBy` or
 * `confirmedCount`; `remainingSeats` is derived and marked `advisory: true`.
 */
export function toPublicTrainSummary(train: Train): PublicTrainSummary {
  return {
    id: train._id,
    name: train.name,
    number: train.number,
    origin: train.origin,
    destination: train.destination,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    timezone: train.timezone,
    fare: train.fare,
    capacity: train.capacity,
    remainingSeats: Math.max(0, train.capacity - train.confirmedCount),
    advisory: true,
  };
}

export function toPublicTrainDetail(train: Train): PublicTrainDetail {
  return {
    ...toPublicTrainSummary(train),
    createdAt: train.createdAt,
    updatedAt: train.updatedAt,
  };
}
