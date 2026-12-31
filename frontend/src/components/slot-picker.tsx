import { format, parseISO } from "date-fns";
import { AvailabilityCalendar } from "@/components/availability-calendar";
import { DaySlots } from "@/components/day-slots";
import { ErrorAlert } from "@/components/error-alert";
import { StepLayout } from "@/components/step-layout";
import { slotsOn, useSlots } from "@/hooks/use-slots";
import { formatTimezone } from "@/lib/timezone";

interface SlotPickerProps {
  timezone: string;
  date: Date | undefined;
  slot: string | undefined;
  error: string | undefined; // why the user was sent back here
  onDateChange: (date: Date) => void;
  onSlotChange: (slot: string) => void;
  onNext: () => void;
}

export function SlotPicker({
  timezone,
  date,
  slot,
  error,
  onDateChange,
  onSlotChange,
  onNext,
}: SlotPickerProps) {
  const { status, days, refresh } = useSlots(timezone);
  const slots = date && slotsOn(days, date);

  return (
    <>
      {error && <ErrorAlert className="mb-4" message={error} />}
      <StepLayout
        title="Available slots"
        description={`Next 7 days, shown in ${formatTimezone(timezone)} time`}
        aside={
          <AvailabilityCalendar
            dates={days.map((day) => parseISO(day.date))}
            selected={date}
            onSelect={onDateChange}
          />
        }
      >
        {date && slots && (
          <h2 className="mb-4 text-base font-medium">{format(date, "EEEE, MMMM d")}</h2>
        )}
        <DaySlots
          status={status}
          slots={slots}
          selected={slot}
          onSelect={onSlotChange}
          onNext={onNext}
          onRefresh={refresh}
        />
      </StepLayout>
    </>
  );
}
