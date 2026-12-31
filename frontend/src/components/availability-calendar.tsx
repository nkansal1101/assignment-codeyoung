import { isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";

interface AvailabilityCalendarProps {
  dates: Date[]; // the only dates that can be opened, oldest first
  selected: Date | undefined;
  onSelect: (date: Date) => void;
}

export function AvailabilityCalendar({ dates, selected, onSelect }: AvailabilityCalendarProps) {
  const fallback = selected ?? new Date(); // while the dates are loading

  return (
    <Calendar
      mode="single"
      required
      selected={selected}
      onSelect={onSelect}
      defaultMonth={selected}
      startMonth={dates[0] ?? fallback}
      endMonth={dates.at(-1) ?? fallback}
      disabled={(date) => !dates.some((available) => isSameDay(available, date))}
      modifiers={{ available: dates }}
      modifiersClassNames={{
        available:
          "[&>button]:rounded-(--cell-radius) [&>button]:bg-primary/10 [&>button]:font-medium [&>button]:text-primary",
      }}
      classNames={{ today: "rounded-full bg-muted" }}
      className="mx-auto p-0 [--cell-radius:9999px] [--cell-size:--spacing(9)] sm:[--cell-size:--spacing(12)]"
    />
  );
}
