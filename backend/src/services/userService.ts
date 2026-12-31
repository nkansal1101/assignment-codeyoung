import { User } from "../models/User";
import { confirmOrder, matchOtp } from "./orderService";

interface UserInput {
  email: string;
  otp: string;
  name: string;
  age?: number;
  timezone: string;
}

export async function createUser({
  email,
  otp,
  name,
  age,
  timezone,
}: UserInput) {
  const result = await matchOtp(email, otp);
  if (!result.order_id) return result;

  const user = await User.create({ email, name, age, timezone });
  return confirmOrder(user, result.order_id);
}
