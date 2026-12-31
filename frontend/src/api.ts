export interface DaySlots {
  date: string; // YYYY-MM-DD in the requested timezone
  slots: string[];
}

export async function fetchSlots(timezone: string, signal: AbortSignal): Promise<DaySlots[]> {
  const response = await fetch(`/api/slots?timezone=${encodeURIComponent(timezone)}`, { signal });
  if (!response.ok) throw new Error(`Slots request failed with status ${response.status}`);
  const { days } = await response.json();
  return days;
}

export interface Failure {
  success: false;
  message: string;
  status: number; // SERVER_ERROR when the server could not be reached
}
export type ApiResult<T = object> = ({ success: true } & T) | Failure;

// Failures with their own handling. Any other one is shown on the form that was submitted.
export const SLOT_TAKEN = 409;
export const SESSION_EXPIRED = 410;
export const SERVER_ERROR = 500; // and above

const GENERIC_ERROR = "Something went wrong, please try again";

/** Never throws: every failure comes back as a message to show the user. */
async function postJson<T = object>(path: string, payload: object): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (response.ok) return body;
    return {
      success: false,
      message: body.message ?? GENERIC_ERROR,
      status: response.status,
    };
  } catch {
    return { success: false, message: GENERIC_ERROR, status: SERVER_ERROR };
  }
}

export interface OrderRequest {
  email: string;
  timezone: string;
  date: string; // YYYY-MM-DD
  slot: string; // exactly as returned by fetchSlots
}

/** Holds the slot and emails an OTP. Fails with status SLOT_TAKEN when the slot is gone. */
export function createOrder(order: OrderRequest) {
  return postJson("/api/orders", order);
}

export interface Booking {
  new_user: false;
  user: string; // the user's name
  mentor: string; // the mentor's name
  class_link: string;
}

/**
 * Confirms the booking, unless `new_user` is true: then the user's details are needed first.
 * Fails with status SESSION_EXPIRED when the OTP is too old.
 */
export function verifyOtp(email: string, otp: string) {
  return postJson<Booking | { new_user: true }>("/api/orders/verify", { email, otp });
}

export interface NewUser {
  email: string;
  otp: string; // the one verifyOtp accepted: the backend checks it again
  name: string;
  age?: number;
  timezone: string;
}

/**
 * Creates the user and confirms the booking the OTP belongs to.
 * Fails with status SESSION_EXPIRED when the OTP is too old.
 */
export function createUser(user: NewUser) {
  return postJson<Booking>("/api/users", user);
}
