import { format } from "date-fns";
import {
  CalendarDaysIcon,
  ClockIcon,
  GlobeIcon,
  UserIcon,
  VideoIcon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Booking } from "@/api";
import { formatTimezone } from "@/lib/timezone";

interface BookingSummaryProps {
  date: Date;
  slot?: string; // missing while another one is being chosen
  timezone: string;
  booking?: Booking; // adds the mentor and the class link once the booking is confirmed
}

export function BookingSummary({ date, slot, timezone, booking }: BookingSummaryProps) {
  return (
    <ul className="grid content-start gap-3 text-left md:max-w-sm md:min-w-64">
      <SummaryRow icon={CalendarDaysIcon}>{format(date, "EEEE, MMMM d, yyyy")}</SummaryRow>
      {slot && <SummaryRow icon={ClockIcon}>{slot}</SummaryRow>}
      <SummaryRow icon={GlobeIcon}>{formatTimezone(timezone)}</SummaryRow>
      {booking && (
        <>
          <SummaryRow icon={UserIcon}>Mentor: {booking.mentor}</SummaryRow>
          <SummaryRow icon={VideoIcon}>
            <a
              href={booking.class_link}
              target="_blank"
              rel="noreferrer"
              className="text-primary underline-offset-4 hover:underline"
            >
              {booking.class_link}
            </a>
          </SummaryRow>
        </>
      )}
    </ul>
  );
}

function SummaryRow({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 font-medium">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </li>
  );
}
