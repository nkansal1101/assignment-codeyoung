import { randomInt } from "node:crypto";
import { DateTime } from "luxon";
import { SESSION_MINUTES, SLOT_MINUTES } from "../constants";
import { redis } from "../db";
import { Mentor } from "../models/Mentor";
import { Order } from "../models/Order";
import { User, type IUser } from "../models/User";
import { OrderStatus } from "../utils/enums";
import { createClassLink } from "../utils/classLink";
import { sendClassLink, sendOtp } from "../utils/email";
import { getFreeWindows } from "./slotService";

interface OrderInput {
  email: string;
  timezone: string;
  date: string;
  slot: string;
}

export async function createOrder({ email, timezone, date, slot }: OrderInput) {
  const [startTime] = slot.split(" - ");
  const start = DateTime.fromFormat(
    `${date} ${startTime}`,
    "yyyy-MM-dd h:mm a",
    {
      zone: timezone,
      locale: "en-US",
    },
  ).toUTC();
  const end = start.plus({ minutes: SLOT_MINUTES });

  const freeWindows = await getFreeWindows(timezone);
  const freeMentors = freeWindows
    .filter((window) => window.start <= start && window.end >= end)
    .map((window) => window.mentor);

  let mentor;
  let lockKey = "";
  while (!mentor && freeMentors.length) {
    const [picked] = freeMentors.splice(randomInt(freeMentors.length), 1);
    const mentorDate = start.setZone(picked.timezone).toISODate();
    lockKey = `lock:${picked.id}:${mentorDate}`;
    const locked = await redis.set(lockKey, "1", "EX", 10, "NX");
    if (!locked) continue;

    // Someone may have booked this mentor after we read the free windows, so look again.
    const latestWindows = await getFreeWindows(timezone);
    const stillFree = latestWindows.some(
      (window) =>
        window.mentor.id === picked.id &&
        window.start <= start &&
        window.end >= end,
    );
    if (stillFree) mentor = picked;
    else await redis.del(lockKey);
  }

  if (!mentor) {
    return {
      status: 409,
      success: false,
      message: "Slot not available, please select another one",
    };
  }

  const otp = randomInt(100000, 1000000).toString();
  const order = new Order({
    mentor_id: mentor._id,
    booking_date: start.toISODate()!,
    slot: `${start.toFormat("HH:mm")}-${end.toFormat("HH:mm")}`,
    status: OrderStatus.PENDING,
  });
  const session = JSON.stringify({ otp, order_id: order.id });

  try {
    await order.save();
    await redis.del(lockKey);
    await Promise.all([
      redis.set(`otp:${email}`, session, "EX", SESSION_MINUTES * 60),
      sendOtp(email, otp, "Use this OTP to confirm your trial class booking."),
    ]);
    return { success: true };
  } catch (error) {
    console.error("Order failed:", error);
    await Order.updateOne(
      { _id: order._id },
      { status: OrderStatus.CANCEL, updated_at: new Date() },
    );
    return {
      status: 500,
      success: false,
      message: "Something went wrong, please try again",
    };
  }
}

export async function matchOtp(email: string, otp: string) {
  const session = await redis.get(`otp:${email}`);
  if (!session) {
    return {
      status: 410,
      success: false,
      message: "Your session has expired. Please start again.",
    };
  }

  const saved = JSON.parse(session);
  if (saved.otp !== otp) {
    return { status: 400, success: false, message: "Wrong OTP" };
  }

  return { success: true, order_id: saved.order_id as string };
}

export async function verifyOtp({
  email,
  otp,
}: {
  email: string;
  otp: string;
}) {
  const result = await matchOtp(email, otp);
  if (!result.order_id) return result;

  const user = await User.findOne({ email });
  if (!user) return { success: true, new_user: true };
  return confirmOrder(user, result.order_id);
}

export async function confirmOrder(user: IUser, orderId: string) {
  const class_link = await createClassLink(orderId);
  const order = await Order.findOneAndUpdate(
    { _id: orderId },
    {
      user_id: user._id,
      status: OrderStatus.SUCCESS,
      class_link,
      updated_at: new Date(),
    },
  );
  await redis.del(`otp:${user.email}`);

  const mentor = await Mentor.findById(order!.mentor_id);
  const [startTime] = order!.slot.split("-");
  const start = DateTime.fromISO(`${order!.booking_date}T${startTime}`, {
    zone: "utc",
    locale: "en-US",
  });
  const format = "d LLL yyyy, h:mm a (z)";

  await Promise.all([
    sendClassLink(
      user.email,
      class_link,
      start.setZone(user.timezone).toFormat(format),
      mentor!.name,
    ),
    sendClassLink(
      mentor!.email,
      class_link,
      start.setZone(mentor!.timezone).toFormat(format),
      user.name,
    ),
  ]);
  return {
    success: true,
    new_user: false,
    class_link,
    mentor: mentor!.name,
    user: user.name,
  };
}
