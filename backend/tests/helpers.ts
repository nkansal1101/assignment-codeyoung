import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { Mentor, type IMentor } from "../src/models/Mentor";
import { Order, type IOrder } from "../src/models/Order";
import { User } from "../src/models/User";
import { OrderStatus } from "../src/utils/enums";

export const NEW_YORK = "America/New_York";
export const LONDON = "Europe/London";

// The model keeps the real Date.now, so without this new orders would ignore the fixed "now" below.
Order.schema.path("created_at").default(() => new Date());

/** Gives every test an empty temporary database and a fixed "now". */
export function useTestDatabase() {
  let server: MongoMemoryServer;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri());
  }, 60_000);

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime("2027-01-04T05:00:00Z"); // midnight in New York
    await Promise.all([Mentor.deleteMany(), Order.deleteMany(), User.deleteMany()]);
  });

  afterAll(async () => {
    vi.useRealTimers();
    await mongoose.disconnect();
    await server.stop();
  });
}

/** By default works 4:30 PM to 10:30 PM in India, which is 11:00 to 17:00 UTC. */
export function addMentor(name: string, shift_start = "16:30", shift_end = "22:30") {
  const email = `${name.toLowerCase()}@example.com`;
  return Mentor.create({ name, email, timezone: "Asia/Kolkata", shift_start, shift_end });
}

/** `booking_date` and `slot` are in UTC, as in the database. */
export function addOrder(mentor: IMentor, booking_date: string, slot: string, extra: Partial<IOrder> = {}) {
  return Order.create({ mentor_id: mentor._id, booking_date, slot, status: OrderStatus.SUCCESS, ...extra });
}
