import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SYNC_FRESHNESS_MS =
  typeof process !== "undefined" &&
  (Number(process.env.NEXT_PUBLIC_LEETCODE_AUTO_SYNC_INTERVAL_MS) ||
    Number(process.env.LEETCODE_AUTO_SYNC_INTERVAL_MS))
    ? Number(
        process.env.NEXT_PUBLIC_LEETCODE_AUTO_SYNC_INTERVAL_MS ||
          process.env.LEETCODE_AUTO_SYNC_INTERVAL_MS
      )
    : 5 * 60 * 1000; // 5 minutes default (300,000 ms)

/**
 * Helper to determine if LeetCode profile data is stale (>5 mins default) or missing/invalid.
 */
export function isSyncStale(lastSynced?: Date | string | number | null): boolean {
  if (!lastSynced) return true;

  let timestamp: number;
  if (typeof lastSynced === "number") {
    timestamp = lastSynced;
  } else if (typeof lastSynced === "string" || lastSynced instanceof Date) {
    timestamp = new Date(lastSynced).getTime();
  } else {
    return true;
  }

  if (isNaN(timestamp) || timestamp <= 0) return true;

  const ageMs = Date.now() - timestamp;
  return ageMs >= SYNC_FRESHNESS_MS;
}

export { getSiteUrl } from "./utils/url";

