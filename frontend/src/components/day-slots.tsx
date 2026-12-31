import { ErrorAlert } from "@/components/error-alert";
import { SlotList } from "@/components/slot-list";
import { SlotListSkeleton } from "@/components/slot-list-skeleton";
import type { SlotsState } from "@/hooks/use-slots";

interface DaySlotsProps {
  status: SlotsState["status"];
  slots: string[] | undefined; // undefined until a date is selected
  selected: string | undefined;
  onSelect: (slot: string) => void;
  onNext: () => void;
  onRefresh: () => void;
}

/** One day's slots, or what to show while they are loading or missing. */
export function DaySlots({
  status,
  slots,
  selected,
  onSelect,
  onNext,
  onRefresh,
}: DaySlotsProps) {
  if (status === "loading") return <SlotListSkeleton />;
  if (status === "error") {
    return (
      <ErrorAlert
        message="Could not load slots, please try again"
        action={{ label: "Refresh", onClick: onRefresh }}
      />
    );
  }
  if (!slots) return <p className="text-muted-foreground">Select a date to see its slots.</p>;
  return <SlotList slots={slots} selected={selected} onSelect={onSelect} onNext={onNext} />;
}
