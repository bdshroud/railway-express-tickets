import { fetchApi } from "@/lib/session"
import type { TrainSearchCriteria } from "@/lib/train-search"
import {
  normalizeAvailability,
  normalizeTrain,
  type TrainAvailability,
  type TrainListItem,
} from "@/lib/trains"

type TrainFilter = Partial<
  Pick<TrainSearchCriteria, "origin" | "destination" | "departureDate">
>

/**
 * Loads trains from the public list endpoint. Without a filter it returns the
 * catalog (up to 100 per page); with one, the API filters by the stations provided.
 */
export async function loadTrains(filter?: TrainFilter): Promise<{
  trains: TrainListItem[]
  error: string | null
}> {
  try {
    const params = new URLSearchParams()
    const origin = filter?.origin?.trim() ?? ""
    const destination = filter?.destination?.trim() ?? ""
    const departureDate = filter?.departureDate?.trim() ?? ""
    if (origin) {
      params.set("origin", origin)
    }
    if (destination) {
      params.set("destination", destination)
    }
    if (departureDate) {
      params.set("departureDate", departureDate)
    }
    params.set("pageSize", "100")

    const query = params.toString()
    const response = await fetchApi(`/api/v1/trains${query ? `?${query}` : ""}`)

    if (!response.ok) {
      return {
        trains: [],
        error: "Could not load trains from the API. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const trains: TrainListItem[] = Array.isArray(body?.data)
      ? body.data
          .map(normalizeTrain)
          .filter(
            (train: TrainListItem | null): train is TrainListItem =>
              train !== null
          )
      : []

    return { trains, error: null }
  } catch {
    return {
      trains: [],
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}

/**
 * Loads one train from the public detail endpoint. A 404 is reported as a
 * missing train rather than an error so the page can render not-found.
 */
export async function loadTrain(trainId: string): Promise<{
  train: TrainListItem | null
  error: string | null
}> {
  try {
    const response = await fetchApi(`/api/v1/trains/${trainId}`)

    if (response.status === 404 || response.status === 400) {
      return { train: null, error: null }
    }
    if (!response.ok) {
      return {
        train: null,
        error: "Could not load the train from the API. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const train = normalizeTrain(body?.data)

    if (!train) {
      return {
        train: null,
        error: "The train response was not in the expected format.",
      }
    }

    return { train, error: null }
  } catch {
    return {
      train: null,
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}

/**
 * Reads live advisory availability from `GET /api/v1/trains/{trainId}/availability`.
 */
export async function loadTrainAvailability(trainId: string): Promise<{
  availability: TrainAvailability | null
  error: string | null
}> {
  try {
    const response = await fetchApi(`/api/v1/trains/${trainId}/availability`)

    if (response.status === 404 || response.status === 400) {
      return { availability: null, error: null }
    }
    if (!response.ok) {
      return {
        availability: null,
        error: "Could not load availability right now. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const availability = normalizeAvailability(body)

    if (!availability) {
      return {
        availability: null,
        error: "The availability response was not in the expected format.",
      }
    }

    return { availability, error: null }
  } catch {
    return {
      availability: null,
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
