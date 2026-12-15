import {
  ADVISORY_AVAILABILITY_NOTE,
  FIXED_TRAIN_CAPACITY,
} from "../../platform/contracts/constants.ts";
import trainService from "../train/train.service.ts";

export interface AvailabilitySnapshot {
  trainId: string;
  capacity: typeof FIXED_TRAIN_CAPACITY;
  remainingSeats: number;
  advisory: true;
  note: typeof ADVISORY_AVAILABILITY_NOTE;
}

const getTrainAvailability = async (
  trainId: string
): Promise<AvailabilitySnapshot | null> => {
  const train = await trainService.loadTrainById(trainId);
  if (!train) {
    return null;
  }

  return {
    trainId: train._id,
    capacity: FIXED_TRAIN_CAPACITY,
    remainingSeats: Math.max(0, train.capacity - train.confirmedCount),
    advisory: true,
    note: ADVISORY_AVAILABILITY_NOTE,
  };
};

export default {
  getTrainAvailability,
};
