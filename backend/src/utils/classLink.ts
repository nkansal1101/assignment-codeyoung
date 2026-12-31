import { BOOKING_DAYS } from "../constants";

export async function createClassLink(orderId: string) {
  const expiresInSeconds = (BOOKING_DAYS + 1) * 24 * 60 * 60;
  try {
    const response = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        privacy: "public",
        properties: { exp: Math.floor(Date.now() / 1000) + expiresInSeconds },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Daily returned ${response.status}`);

    const room = (await response.json()) as { url: string };
    return room.url;
  } catch (error) {
    console.error("Daily room not created, using Jitsi:", error);
    return `https://meet.jit.si/codeyoung-${orderId}`;
  }
}
