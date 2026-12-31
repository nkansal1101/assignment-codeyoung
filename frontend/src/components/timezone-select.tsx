import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { formatTimezone, TIMEZONES } from "@/lib/timezone";

interface TimezoneSelectProps {
  id: string;
  value: string | null;
  onChange: (timezone: string | null) => void;
  placeholder: string;
}

export function TimezoneSelect({ id, value, onChange, placeholder }: TimezoneSelectProps) {
  return (
    <Combobox
      items={TIMEZONES}
      itemToStringLabel={formatTimezone}
      value={value}
      onValueChange={onChange}
    >
      <ComboboxInput id={id} placeholder={placeholder} showClear={!!value} className="h-10" />
      <ComboboxContent>
        <ComboboxEmpty>No timezone found.</ComboboxEmpty>
        <ComboboxList>
          {(timezone: string) => (
            <ComboboxItem key={timezone} value={timezone}>
              {formatTimezone(timezone)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
