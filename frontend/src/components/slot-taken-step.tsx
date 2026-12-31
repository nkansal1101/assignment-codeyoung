import type { ReactNode } from "react";
import { DaySlots } from "@/components/day-slots";
import { ErrorAlert } from "@/components/error-alert";
import { StepLayout } from "@/components/step-layout";
import { Button } from "@/components/ui/button";
import { slotsOn, useSlots } from "@/hooks/use-slots";

interface SlotTakenStepProps {
  timezone: string;
  date: Date;
  takenSlot: string;
  message: string;
  slot: string | undefined;
  summary: ReactNode;
  onSlotChange: (slot: string) => void;
  onNext: () => void;
  onChangeDate: () => void;
}

/** Offers the other slots of the same date after the chosen one was taken. */
export function SlotTakenStep({
  timezone,
  date,
  takenSlot,
  message,
  slot,
  summary,
  onSlotChange,
  onNext,
  onChangeDate,
}: SlotTakenStepProps) {
  const { status, days, refresh } = useSlots(timezone);
  const slots = (slotsOn(days, date) ?? []).filter((other) => other !== takenSlot);
  const isDateFull = status === "success" && slots.length === 0;

  return (
    <StepLayout
      title={isDateFull ? "Select another date" : "Select another slot"}
      description={
        isDateFull
          ? "All slots on this date are booked"
          : "These are the other slots on the same date"
      }
      aside={summary}
      onBack={onChangeDate}
    >
      <ErrorAlert
        className="mb-4"
        message={isDateFull ? "This date is not available, please select another one" : message}
      />
      {isDateFull ? (
        <Button className="h-10 w-full" onClick={onChangeDate}>
          Open calendar
        </Button>
      ) : (
        <DaySlots
          status={status}
          slots={slots}
          selected={slot}
          onSelect={onSlotChange}
          onNext={onNext}
          onRefresh={refresh}
        />
      )}
    </StepLayout>
  );
}
