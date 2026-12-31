import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { redis } from "../src/db";
import { errorHandler } from "../src/middleware/errorHandler";
import { Order } from "../src/models/Order";
import { User } from "../src/models/User";
import router from "../src/router";
import { sendClassLink, sendOtp } from "../src/utils/email";
import { OrderStatus } from "../src/utils/enums";
import { addMentor, addOrder, LONDON, NEW_YORK, useTestDatabase } from "./helpers";

// Redis, email and Daily are replaced, so the tests need no accounts and no .env file.
const redisData = vi.hoisted(() => new Map<string, string>());
vi.mock("../src/db", () => ({
  redis: {
    get: async (key: string) => redisData.get(key) ?? null,
    set: async (key: string, value: string, ...options: unknown[]) => {
      if (options.includes("NX") && redisData.has(key)) return null;
      redisData.set(key, value);
      return "OK";
    },
    del: async (key: string) => Number(redisData.delete(key)),
  },
}));
vi.mock("../src/utils/email", () => ({ sendOtp: vi.fn(), sendClassLink: vi.fn() }));
vi.mock("../src/utils/classLink", () => ({
  createClassLink: async (orderId: string) => `https://class.test/${orderId}`,
}));

useTestDatabase();
beforeEach(() => {
  redisData.clear();
  vi.clearAllMocks();
});

const app = express().use(express.json()).use("/api", router).use(errorHandler);
const post = (path: string, body: object) => request(app).post(`/api${path}`).send(body);

const SIX_AM = "6:00 AM - 7:00 AM"; // 11:00-12:00 UTC
const EIGHT_AM = "8:00 AM - 9:00 AM"; // 13:00-14:00 UTC
const EMAIL = "meena@example.com";

function book(slot: string, { email = EMAIL, date = "2027-01-05", timezone = NEW_YORK } = {}) {
  return post("/orders", { email, timezone, date, slot });
}
const lastOtp = () => vi.mocked(sendOtp).mock.calls.at(-1)![1];

describe("booking", () => {
  it("books a class for a new customer and tells both sides in their own time", async () => {
    await addMentor("Pooja");

    const booked = await book("11:00 AM - 12:00 PM", { timezone: LONDON });
    expect(booked.status).toBe(200);
    expect(await Order.findOne()).toMatchObject({
      booking_date: "2027-01-05",
      slot: "11:00-12:00",
      status: "pending",
    });

    const otp = lastOtp();
    const verified = await post("/orders/verify", { email: EMAIL, otp });
    expect(verified.body).toEqual({ success: true, new_user: true });

    const created = await post("/users", { email: EMAIL, otp, name: "Meena", timezone: LONDON });
    const order = (await Order.findOne())!;
    const user = (await User.findOne())!;
    const link = `https://class.test/${order.id}`;
    expect(created.body).toMatchObject({ success: true, mentor: "Pooja", class_link: link });
    expect(order).toMatchObject({ status: "success", class_link: link, user_id: user._id });
    expect(sendClassLink).toHaveBeenCalledTimes(2);
    expect(sendClassLink).toHaveBeenCalledWith(EMAIL, link, "5 Jan 2027, 11:00 AM (Europe/London)", "Pooja");
    expect(sendClassLink).toHaveBeenCalledWith("pooja@example.com", link, "5 Jan 2027, 4:30 PM (Asia/Kolkata)", "Meena");
  });

  it("books straight after the OTP for an existing customer", async () => {
    await addMentor("Pooja");
    await User.create({ email: EMAIL, name: "Meena", timezone: NEW_YORK });
    await book(SIX_AM);

    const verified = await post("/orders/verify", { email: EMAIL, otp: lastOtp() });
    expect(verified.body).toMatchObject({ success: true, new_user: false, mentor: "Pooja" });
    expect((await Order.findOne())!.status).toBe("success");
  });

  it("saves the same UTC time before and after the US clock change", async () => {
    await addMentor("Pooja");
    vi.setSystemTime("2027-03-12T12:00:00Z");

    await book("6:00 AM - 7:00 AM", { date: "2027-03-13" });
    await book("7:00 AM - 8:00 AM", { date: "2027-03-14" });
    const orders = await Order.find().sort({ booking_date: 1 });
    expect(orders.map((order) => `${order.booking_date} ${order.slot}`)).toEqual([
      "2027-03-13 11:00-12:00",
      "2027-03-14 11:00-12:00",
    ]);
  });

  it("saves the next UTC date for a late evening class in the US", async () => {
    await addMentor("Rahul", "00:30", "09:30");
    await book("10:00 PM - 11:00 PM");
    expect(await Order.findOne()).toMatchObject({ booking_date: "2027-01-06", slot: "03:00-04:00" });
  });
});

describe("OTP", () => {
  it("rejects a wrong OTP and does not create a user", async () => {
    await addMentor("Pooja");
    await book(SIX_AM);

    const verified = await post("/orders/verify", { email: EMAIL, otp: "000000" });
    const created = await post("/users", { email: EMAIL, otp: "000000", name: "Meena", timezone: NEW_YORK });
    for (const response of [verified, created]) {
      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Wrong OTP");
    }
    expect(await User.countDocuments()).toBe(0);
    expect((await Order.findOne())!.status).toBe("pending");
  });

  it("asks to start again when the OTP has expired", async () => {
    const verified = await post("/orders/verify", { email: EMAIL, otp: "123456" });
    expect(verified.status).toBe(410);
    expect(verified.body.message).toBe("Your session has expired. Please start again.");
  });

  it("does not report success when the OTP email fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(sendOtp).mockRejectedValueOnce(new Error("email server is down"));
    await addMentor("Pooja");

    const booked = await book(SIX_AM);
    expect(booked.status).toBe(500);
    expect(booked.body.success).toBe(false);
  });
});

describe("slot not available", () => {
  it("returns 409 when every mentor is booked at that time", async () => {
    const pooja = await addMentor("Pooja");
    await addOrder(pooja, "2027-01-05", "11:00-12:00");

    const booked = await book(SIX_AM);
    expect(booked.status).toBe(409);
    expect(booked.body.message).toBe("Slot not available, please select another one");
    expect(sendOtp).not.toHaveBeenCalled();
  });

  it("gives the slot to another free mentor", async () => {
    const pooja = await addMentor("Pooja");
    const imran = await addMentor("Imran");
    await addOrder(pooja, "2027-01-05", "11:00-12:00");

    await book(SIX_AM);
    expect((await Order.findOne({ status: OrderStatus.PENDING }))!.mentor_id).toEqual(imran._id);
  });
});

describe("customers booking at the same moment", () => {
  const customers = (count: number) => Array.from({ length: count }, (_, n) => `customer${n}@example.com`);

  it("gives a mentor's slot to only one of them", async () => {
    await addMentor("Pooja");

    const results = await Promise.all(customers(5).map((email) => book(SIX_AM, { email })));
    expect(results.map((result) => result.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("checks again after the lock, in case someone has just booked the mentor", async () => {
    const pooja = await addMentor("Pooja");
    vi.spyOn(redis, "set").mockImplementationOnce(async () => {
      await addOrder(pooja, "2027-01-05", "11:00-12:00"); // Alice finishes just before Meena gets the lock
      return "OK";
    });

    expect((await book(SIX_AM)).status).toBe(409);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("never gives a mentor a third class in a day", async () => {
    const pooja = await addMentor("Pooja");
    await addOrder(pooja, "2027-01-05", "15:00-16:00");

    await Promise.all([
      book(SIX_AM, { email: "alice@example.com" }),
      book(EIGHT_AM, { email: "komal@example.com" }),
    ]);
    expect(await Order.countDocuments({ mentor_id: pooja._id })).toBe(2);
  });

  it("gives each of them a different mentor when enough are free", async () => {
    for (const name of ["Pooja", "Imran", "Neha"]) await addMentor(name);

    const results = await Promise.all(customers(3).map((email) => book(SIX_AM, { email })));
    expect(results.map((result) => result.status)).toEqual([200, 200, 200]);
    expect(await Order.distinct("mentor_id")).toHaveLength(3);
  });

  it("lets the next customer book the same mentor's other slot right away", async () => {
    await addMentor("Pooja");
    expect((await book(SIX_AM, { email: "alice@example.com" })).status).toBe(200);
    expect((await book(EIGHT_AM, { email: "komal@example.com" })).status).toBe(200);
  });
});

describe("unexpected errors", () => {
  it("returns 500 with a clear message when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(Order, "find").mockImplementationOnce(() => {
      throw new Error("database is down");
    });

    const response = await request(app).get("/api/slots").query({ timezone: NEW_YORK });
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, message: "Something went wrong, please try again" });
  });
});

describe("validation", () => {
  const valid = { email: EMAIL, timezone: NEW_YORK, date: "2027-01-05", slot: SIX_AM };

  it.each([
    ["Invalid email", { ...valid, email: "meena" }],
    ["Invalid timezone", { ...valid, timezone: "Mars/Base" }],
    ["Invalid date", { ...valid, date: "5 Jan" }],
    ["Slot is required", { ...valid, slot: undefined }],
  ])("returns 400: %s", async (message, body) => {
    const response = await post("/orders", body);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(message);
  });

  it("returns 400 when the calendar is asked for an unknown timezone", async () => {
    const response = await request(app).get("/api/slots").query({ timezone: "Mars/Base" });
    expect(response.status).toBe(400);
  });
});
