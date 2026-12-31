export const BROWSER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const TIMEZONES = Intl.supportedValuesOf("timeZone");

export function formatTimezone(timezone: string) {
  return timezone.replaceAll("_", " ");
}
