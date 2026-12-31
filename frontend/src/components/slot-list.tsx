import { Button } from "@/components/ui/button";

interface SlotListProps {
  slots: string[];
  selected: string | undefined;
  onSelect: (slot: string) => void;
  onNext: () => void;
}

export function SlotList({ slots, selected, onSelect, onNext }: SlotListProps) {
  if (slots.length === 0) {
    return <p className="text-muted-foreground">No slot available for this day.</p>;
  }

  return (
    <ul className="-m-1 grid gap-2 p-1 md:max-h-80 md:overflow-y-auto">
      {slots.map((slot) => {
        const isSelected = slot === selected;
        return (
          <li key={slot} className="flex gap-2">
            <Button
              variant={isSelected ? "secondary" : "outline"}
              className="h-10 flex-1 tabular-nums"
              aria-pressed={isSelected}
              onClick={() => onSelect(slot)}
            >
              {slot}
            </Button>
            {isSelected && (
              <Button className="h-10 px-5" onClick={onNext}>
                Next
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
