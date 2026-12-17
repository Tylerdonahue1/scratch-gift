import { DateTime } from "luxon";

export type OccasionPreset = "christmas" | "new_year" | "valentine" | "birthday" | "hanukkah" | "now";

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  zone: string;
}

/**
 * First night of Hanukkah (evening) by Gregorian year.
 * Lunar dates. [unverified] against a published calendar; replace this table if a date is wrong.
 */
export const HANUKKAH_FIRST_NIGHT: Record<number, { month: number; day: number }> = {
  2025: { month: 12, day: 14 },
  2026: { month: 12, day: 4 },
  2027: { month: 12, day: 24 },
  2028: { month: 12, day: 12 },
  2029: { month: 12, day: 1 },
  2030: { month: 12, day: 20 },
  2031: { month: 12, day: 9 },
  2032: { month: 11, day: 27 },
};

export function isValidZone(zone: string): boolean {
  return DateTime.now().setZone(zone).isValid;
}

/**
 * Resolve a wall-clock time in an IANA zone.
 * Luxon moves a spring-forward gap forward to the next valid local time.
 * On the fall-back repeat it keeps the later offset (standard time).
 */
export function resolveZonedTime(parts: ZonedParts): Date {
  if (!isValidZone(parts.zone)) throw new Error("invalid_zone");
  const local = DateTime.fromObject(
    {
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      second: 0,
      millisecond: 0,
    },
    { zone: parts.zone },
  );
  if (!local.isValid) throw new Error("invalid_time");
  return local.toUTC().toJSDate();
}

export function assertFuture(instant: Date, now: Date): void {
  if (instant.getTime() <= now.getTime()) throw new Error("past_time");
}

function atHour(year: number, month: number, day: number, hour: number, zone: string): Date {
  return resolveZonedTime({ year, month, day, hour, minute: 0, zone });
}

function nextBirthday(month: number, day: number, hour: number, zone: string, now: DateTime): Date {
  const thisYear = atHour(now.year, month, day, hour, zone);
  if (thisYear.getTime() > now.toUTC().toJSDate().getTime()) return thisYear;
  return atHour(now.year + 1, month, day, hour, zone);
}

export function upcomingPreset(
  preset: OccasionPreset,
  zone: string,
  now: Date,
  birthday?: { month: number; day: number },
): Date | null {
  if (!isValidZone(zone)) throw new Error("invalid_zone");
  if (preset === "now") return null;
  const local = DateTime.fromJSDate(now, { zone });
  if (preset === "christmas") {
    return nextBirthday(12, 25, 8, zone, local);
  }
  if (preset === "new_year") {
    return nextBirthday(1, 1, 8, zone, local);
  }
  if (preset === "valentine") {
    return nextBirthday(2, 14, 8, zone, local);
  }
  if (preset === "birthday") {
    if (!birthday) throw new Error("birthday_required");
    return nextBirthday(birthday.month, birthday.day, 9, zone, local);
  }
  const years = Object.keys(HANUKKAH_FIRST_NIGHT)
    .map((year) => Number(year))
    .sort((a, b) => a - b);
  for (const year of years) {
    const night = HANUKKAH_FIRST_NIGHT[year];
    if (!night) continue;
    const instant = atHour(year, night.month, night.day, 18, zone);
    if (instant.getTime() > now.getTime()) return instant;
  }
  throw new Error("hanukkah_table_exhausted");
}

/** From Dec 24 6:00 PM in the visitor's zone, through Christmas Day. */
export function isLastMinuteSeason(now: Date, zone: string): boolean {
  if (!isValidZone(zone)) return false;
  const local = DateTime.fromJSDate(now, { zone });
  if (local.month !== 12) return false;
  if (local.day === 24 && local.hour >= 18) return true;
  return local.day === 25;
}

export function formatOpenLabel(instant: Date | null, zone: string): string {
  if (!instant) return "Right away, when they tap your link";
  const local = DateTime.fromJSDate(instant, { zone });
  return local.toFormat("MMM d · h:mm a") + " their time";
}
