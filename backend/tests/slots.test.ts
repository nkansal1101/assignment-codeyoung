import { describe, expect, it, vi } from "vitest";
import { Order } from "../src/models/Order";
import { getAvailableSlots } from "../src/services/slotService";
import { OrderStatus } from "../src/utils/enums";
import { addMentor, addOrder, LONDON, NEW_YORK, useTestDatabase } from "./helpers";

useTestDatabase();

async function slotsOn(date: string, timezone: string) {
  const days = await getAvailableSlots(timezone);
  return days.find((day) => day.date === date)!.slots;
}

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

describe("calendar", () => {
  it("shows the next 7 days in the customer's own time", async () => {
    await addMentor("Pooja");

    const days = await getAvailableSlots(NEW_YORK);
    expect(days.map((day) => day.date)).toEqual([
      "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10",
    ]);
    expect(await slotsOn("2027-01-05", NEW_YORK)).toEqual([
      "6:00 AM - 7:00 AM", "7:00 AM - 8:00 AM", "8:00 AM - 9:00 AM",
      "9:00 AM - 10:00 AM", "10:00 AM - 11:00 AM", "11:00 AM - 12:00 PM",
    ]);
    expect((await slotsOn("2027-01-05", LONDON))[0]).toBe("11:00 AM - 12:00 PM");
  });

  it("shows a time once even if several mentors are free", async () => {
    await addMentor("Pooja");
    await addMentor("Imran", "16:30", "21:30");

    expect(await slotsOn("2027-01-05", NEW_YORK)).toHaveLength(6);
  });

  it("hides times that have already passed", async () => {
    await addMentor("Pooja");
    vi.setSystemTime("2027-01-05T13:30:00Z"); // 8:30 AM in New York

    expect(await slotsOn("2027-01-05", NEW_YORK)).toEqual([
      "9:00 AM - 10:00 AM", "10:00 AM - 11:00 AM", "11:00 AM - 12:00 PM",
    ]);
  });

  it("hides a time only when no mentor is left for it", async () => {
    const pooja = await addMentor("Pooja");
    const imran = await addMentor("Imran");

    await addOrder(pooja, "2027-01-05", "11:00-12:00");
    expect(await slotsOn("2027-01-05", NEW_YORK)).toContain("6:00 AM - 7:00 AM");

    await addOrder(imran, "2027-01-05", "11:00-12:00");
    expect(await slotsOn("2027-01-05", NEW_YORK)).not.toContain("6:00 AM - 7:00 AM");
  });
});

describe("2 classes per mentor per day", () => {
  it("closes only that day after 2 classes", async () => {
    const pooja = await addMentor("Pooja");
    await addOrder(pooja, "2027-01-05", "11:00-12:00");
    await addOrder(pooja, "2027-01-05", "14:00-15:00");

    expect(await slotsOn("2027-01-05", NEW_YORK)).toEqual([]);
    expect(await slotsOn("2027-01-06", NEW_YORK)).toHaveLength(6);
  });

  it("counts the mentor's day in India, even when it covers two UTC dates", async () => {
    const rahul = await addMentor("Rahul", "00:30", "09:30");
    // Both are on 6 January in India.
    await addOrder(rahul, "2027-01-05", "19:00-20:00");
    await addOrder(rahul, "2027-01-06", "03:00-04:00");

    expect(await slotsOn("2027-01-05", NEW_YORK)).toEqual([]);
    expect(await slotsOn("2027-01-06", NEW_YORK)).toHaveLength(9);
  });
});

describe("pending and cancelled orders", () => {
  it("keeps the slot while the OTP is valid and frees it afterwards", async () => {
    const pooja = await addMentor("Pooja");
    const order = await addOrder(pooja, "2027-01-05", "11:00-12:00", {
      status: OrderStatus.PENDING,
      created_at: minutesAgo(15),
    });
    expect(await slotsOn("2027-01-05", NEW_YORK)).not.toContain("6:00 AM - 7:00 AM");

    await Order.updateOne({ _id: order._id }, { created_at: minutesAgo(17) });
    expect(await slotsOn("2027-01-05", NEW_YORK)).toContain("6:00 AM - 7:00 AM");
    expect((await Order.findById(order._id))!.status).toBe("cancel");
  });

  it("never cancels a confirmed order", async () => {
    const pooja = await addMentor("Pooja");
    const order = await addOrder(pooja, "2027-01-05", "11:00-12:00", { created_at: minutesAgo(5000) });

    expect(await slotsOn("2027-01-05", NEW_YORK)).not.toContain("6:00 AM - 7:00 AM");
    expect((await Order.findById(order._id))!.status).toBe("success");
  });
});

describe("Daylight Saving Time", () => {
  it("moves the slots by an hour when US clocks change on 14 March 2027", async () => {
    await addMentor("Pooja");
    vi.setSystemTime("2027-03-12T12:00:00Z");

    expect((await slotsOn("2027-03-13", NEW_YORK))[0]).toBe("6:00 AM - 7:00 AM");
    expect((await slotsOn("2027-03-14", NEW_YORK))[0]).toBe("7:00 AM - 8:00 AM");
    expect((await slotsOn("2027-03-14", LONDON))[0]).toBe("11:00 AM - 12:00 PM"); // UK has not changed yet
    expect((await slotsOn("2027-03-14", "America/Phoenix"))[0]).toBe("4:00 AM - 5:00 AM"); // no DST in Arizona
    expect((await slotsOn("2027-03-13", "America/Phoenix"))[0]).toBe("4:00 AM - 5:00 AM");
  });

  it("moves the slots by an hour when UK and Irish clocks change on 28 March 2027", async () => {
    await addMentor("Pooja");
    vi.setSystemTime("2027-03-26T12:00:00Z");

    for (const timezone of [LONDON, "Europe/Dublin"]) {
      expect((await slotsOn("2027-03-27", timezone))[0]).toBe("11:00 AM - 12:00 PM");
      expect((await slotsOn("2027-03-28", timezone))[0]).toBe("12:00 PM - 1:00 PM");
    }
  });

  it("shows 1 AM only once when UK clocks go back on 31 October 2027", async () => {
    const rahul = await addMentor("Rahul", "00:30", "09:30");
    vi.setSystemTime("2027-10-29T12:00:00Z");
    expect((await slotsOn("2027-10-31", LONDON)).slice(0, 3)).toEqual([
      "12:00 AM - 1:00 AM", "1:00 AM - 2:00 AM", "2:00 AM - 3:00 AM",
    ]);

    // The second 1 AM stays hidden even when the first one is booked.
    await addOrder(rahul, "2027-10-31", "00:00-01:00");
    expect((await slotsOn("2027-10-31", LONDON)).slice(0, 2)).toEqual([
      "12:00 AM - 1:00 AM", "2:00 AM - 3:00 AM",
    ]);
  });
});
