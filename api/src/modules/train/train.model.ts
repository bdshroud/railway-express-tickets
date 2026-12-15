import { db } from "../../config/db.ts";

export interface Train {
  _id: string;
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
  confirmedCount: number;
  /** User id of the Operator or Admin who created the train. */
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/** Fields a staff client may supply when creating a train. */
export type NewTrain = Pick<
  Train,
  | "name"
  | "number"
  | "origin"
  | "destination"
  | "departureTime"
  | "arrivalTime"
  | "fare"
>;

export const trainCollection = db.collection<Train>("trains");
