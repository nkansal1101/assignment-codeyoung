import { isSameDay, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import { fetchSlots, type DaySlots } from "@/api";

export type SlotsState =
  | { status: "loading" | "error"; days: [] }
  | { status: "success"; days: DaySlots[] };

const LOADING: SlotsState = { status: "loading", days: [] };

export function useSlots(timezone: string) {
  const [state, setState] = useState<SlotsState>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchSlots(timezone, controller.signal)
      .then((days) => setState({ status: "success", days }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error", days: [] });
      });
    return () => controller.abort();
  }, [timezone, attempt]);

  function refresh() {
    setState(LOADING);
    setAttempt(attempt + 1);
  }

  return { ...state, refresh };
}

export function slotsOn(days: DaySlots[], date: Date) {
  return days.find((day) => isSameDay(parseISO(day.date), date))?.slots;
}
