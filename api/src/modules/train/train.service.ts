import { ObjectId, type Filter, type Sort } from "mongodb";

import {
  FIXED_TRAIN_CAPACITY,
  TRAIN_TIMEZONE,
} from "../../platform/contracts/constants.ts";
import {
  toPublicTrainDetail,
  type PublicTrainDetail,
} from "./train.presenter.ts";
import { trainCollection, type NewTrain, type Train } from "./train.model.ts";

export const TRAIN_SORT_OPTIONS = [
  "departureTime:asc",
  "departureTime:desc",
  "fare:asc",
  "fare:desc",
  "createdAt:desc",
] as const;

export type TrainSort = (typeof TRAIN_SORT_OPTIONS)[number];

export function isTrainSort(value: unknown): value is TrainSort {
  return (
    typeof value === "string" &&
    (TRAIN_SORT_OPTIONS as readonly string[]).includes(value)
  );
}

export type TrainFilter = {
  origin?: string;
  destination?: string;
  departureDate?: string;
  page?: number;
  pageSize?: number;
  sort?: TrainSort;
};

export interface LoadTrainsResult {
  trains: Train[];
  totalItems: number;
}

/** Fields a staff client may change after creation (PERM-007). */
export type TrainUpdate = Partial<
  Pick<
    Train,
    | "name"
    | "number"
    | "origin"
    | "destination"
    | "departureTime"
    | "arrivalTime"
    | "fare"
  >
>;

export interface TrainRepositoryPort {
  findPage: (
    query: Filter<Train>,
    sort: Sort,
    skip: number,
    limit: number
  ) => Promise<Train[]>;
  count: (query: Filter<Train>) => Promise<number>;
  findById: (trainId: string) => Promise<Train | null>;
  insert: (train: Train) => Promise<Train>;
  updateFields: (trainId: string, input: TrainUpdate) => Promise<Train | null>;
}

const mongoTrainRepository: TrainRepositoryPort = {
  findPage: (query, sort, skip, limit) =>
    trainCollection
      .find(query, { projection: { createdBy: 0 } })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .toArray(),
  count: (query) => trainCollection.countDocuments(query),
  findById: (trainId) => trainCollection.findOne({ _id: trainId }),
  insert: async (train) => {
    await trainCollection.insertOne(train);
    return train;
  },
  updateFields: (trainId, input) =>
    trainCollection.findOneAndUpdate(
      { _id: trainId },
      { $set: { ...input, updatedAt: new Date().toISOString() } },
      { returnDocument: "after", projection: { createdBy: 0 } }
    ),
};

let activeRepository: TrainRepositoryPort = mongoTrainRepository;

export function setTrainRepository(repo: TrainRepositoryPort): void {
  activeRepository = repo;
}

export function resetTrainRepository(): void {
  activeRepository = mongoTrainRepository;
}

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function sortSpec(sort: TrainSort): Sort {
  switch (sort) {
    case "departureTime:asc":
      return { departureTime: 1, _id: 1 };
    case "departureTime:desc":
      return { departureTime: -1, _id: 1 };
    case "fare:asc":
      return { "fare.amountMinor": 1, departureTime: 1 };
    case "fare:desc":
      return { "fare.amountMinor": -1, departureTime: 1 };
    case "createdAt:desc":
      return { createdAt: -1 };
  }
}

const loadTrains = async (filter?: TrainFilter): Promise<LoadTrainsResult> => {
  const query: Filter<Train> = {};

  // Basic route search: case-insensitive partial station names. Dated-service
  // matching stays deferred under DAMB-001.
  if (filter?.origin) {
    query.origin = {
      $regex: escapeRegex(filter.origin),
      $options: "i",
    };
  }
  if (filter?.destination) {
    query.destination = {
      $regex: escapeRegex(filter.destination),
      $options: "i",
    };
  }

  const page = filter?.page ?? 1;
  const pageSize = filter?.pageSize ?? 20;
  const sort = filter?.sort ?? "departureTime:asc";
  const skip = (page - 1) * pageSize;

  const [trains, totalItems] = await Promise.all([
    activeRepository.findPage(query, sortSpec(sort), skip, pageSize),
    activeRepository.count(query),
  ]);

  return { trains, totalItems };
};

const loadTrainById = (trainId: string): Promise<Train | null> => {
  if (!ObjectId.isValid(trainId)) {
    return Promise.resolve(null);
  }

  return activeRepository.findById(trainId);
};

const loadPublicTrainById = async (
  trainId: string
): Promise<PublicTrainDetail | null> => {
  const train = await loadTrainById(trainId);
  return train ? toPublicTrainDetail(train) : null;
};

/**
 * Updates only the approved staff fields (PERM-007). Capacity, the counter, and
 * ownership are never part of the update, so they cannot be overwritten.
 */
const updateTrain = (
  trainId: string,
  input: TrainUpdate
): Promise<Train | null> => {
  if (!ObjectId.isValid(trainId)) {
    return Promise.resolve(null);
  }

  return activeRepository.updateFields(trainId, input);
};

const createTrain = async (
  input: NewTrain,
  createdBy: string
): Promise<Train> => {
  const now = new Date().toISOString();
  const train: Train = {
    _id: new ObjectId().toHexString(),
    ...input,
    timezone: TRAIN_TIMEZONE,
    capacity: FIXED_TRAIN_CAPACITY,
    confirmedCount: 0,
    createdBy,
    createdAt: now,
    updatedAt: now,
  };

  return activeRepository.insert(train);
};

export default {
  loadTrains,
  loadTrainById,
  loadPublicTrainById,
  createTrain,
  updateTrain,
};
