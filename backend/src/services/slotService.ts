import { DateTime } from "luxon";
import { BOOKING_DAYS, MAX_CLASSES_PER_DAY, SESSION_MINUTES, SLOT_MINUTES } from "../constants";
import { Mentor } from "../models/Mentor";
import { Order } from "../models/Order";
import { OrderStatus } from "../utils/enums";

export async function getFreeWindows(timezone: string) {
  const today = DateTime.now().setZone(timezone).startOf("day");
  const from = today.toUTC();
  const to = today.plus({ days: BOOKING_DAYS }).toUTC();

  // 1 minute more than the OTP, so an order is never cancelled while its OTP still works.
  const expiry = DateTime.utc().minus({ minutes: SESSION_MINUTES + 1 }).toJSDate();
  await Order.updateMany(
    { status: OrderStatus.PENDING, created_at: { $lt: expiry } },
    { status: OrderStatus.CANCEL, updated_at: new Date() },
  );

  const orders = await Order.find({
    booking_date: {
      $gte: from.minus({ days: 1 }).toISODate()!,
      $lte: to.plus({ days: 1 }).toISODate()!,
    },
    status: { $ne: OrderStatus.CANCEL },
  });

  const mentors = await Mentor.find();

  const freeWindows = [];
  for (const mentor of mentors) {
    for (let day = 0; day <= BOOKING_DAYS; day++) {
      const mentorDate = from
        .setZone(mentor.timezone)
        .plus({ days: day })
        .toISODate()!;
      const booked = orders
        .filter((order) => order.mentor_id.equals(mentor.id))
        .map((order) => {
          const [startTime] = order.slot.split("-");
          return DateTime.fromISO(`${order.booking_date}T${startTime}`, { zone: "utc" });
        })
        .filter((start) => start.setZone(mentor.timezone).toISODate() === mentorDate)
        .sort((a, b) => a.toMillis() - b.toMillis());

      if (booked.length >= MAX_CLASSES_PER_DAY) continue;

      let start = DateTime.fromISO(`${mentorDate}T${mentor.shift_start}`, {
        zone: mentor.timezone,
      }).toUTC();
      const end = DateTime.fromISO(`${mentorDate}T${mentor.shift_end}`, {
        zone: mentor.timezone,
      }).toUTC();

      for (const bookedStart of booked) {
        if (start < bookedStart)
          freeWindows.push({ mentor, start, end: bookedStart });
        start = bookedStart.plus({ minutes: SLOT_MINUTES });
      }
      if (start < end) freeWindows.push({ mentor, start, end });
    }
  }
  return freeWindows;
}

export async function getAvailableSlots(timezone: string) {
  const today = DateTime.now().setZone(timezone).startOf("day");
  const freeWindows = await getFreeWindows(timezone);

  const slotTimes = new Set<string>();
  for (const window of freeWindows) {
    let slot = window.start;
    while (slot.plus({ minutes: SLOT_MINUTES }) <= window.end) {
      if (slot > DateTime.utc()) slotTimes.add(slot.toISO()!);
      slot = slot.plus({ minutes: SLOT_MINUTES });
    }
  }
  const clubbedSlots = [...slotTimes]
    .sort()
    .map((time) => DateTime.fromISO(time, { zone: timezone, locale: "en-US" }))
    // When clocks go back, 1:00 AM comes twice. Show only the first one.
    .filter((slot) => slot.toMillis() === slot.getPossibleOffsets()[0].toMillis());

  const days = [];
  for (let day = 0; day < BOOKING_DAYS; day++) {
    const date = today.plus({ days: day }).toISODate()!;
    const slots = clubbedSlots
      .filter((slot) => slot.toISODate() === date)
      .map((slot) => {
        // Clocks never change on 1 January, so the text always shows a 1 hour class.
        const end = slot.set({ month: 1, day: 1 }).plus({ minutes: SLOT_MINUTES });
        return `${slot.toFormat("h:mm a")} - ${end.toFormat("h:mm a")}`;
      });
    days.push({ date, slots });
  }
  return days;
}
