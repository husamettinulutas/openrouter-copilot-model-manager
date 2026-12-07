import type { CacheMetadata } from '../types/models';

/**
 * Should the catalogue be re-fetched now?
 *
 * Separated from the timer in `extension.ts` so the rule can be tested without a VS Code host.
 * The timer only supplies the clock (`now`), the user's interval, and the cache metadata.
 *
 * - `minutes <= 0` disables the scheduled refresh (the default), so age alone never triggers a
 *   fetch.
 * - An outdated cache schema is the one exception: those models were already discarded by
 *   `loadFromDisk`, so they are refetched once even when the schedule is off. This is
 *   self-terminating - the next successful save writes the current version.
 * - A cache with no metadata has never been written, so it counts as overdue.
 * - `minutes` is clamped to the documented 1..1440 range, and a timestamp in the future counts as
 *   overdue rather than waiting for the clock to catch up.
 * - The comparison is `>=`: at exactly the interval, it is due. Using `>` would make an
 *   interval of 1 minute fetch at 1m00.001s but not at 1m00.000s, which is not worth explaining.
 */
export function shouldRefreshCatalogue(
  meta: CacheMetadata | undefined,
  minutes: number,
  now: number,
  expectedVersion?: string
): boolean {
  // A cache written by an older schema is refetched once even when the optional refresh is
  // disabled. `loadFromDisk` discards such a cache, so returning false here would leave the picker
  // empty after an upgrade until the user opened the panel by hand.
  if (meta && expectedVersion !== undefined && meta.version !== expectedVersion) {
    return true;
  }
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return false;
  }
  if (!meta || !Number.isFinite(meta.lastUpdated)) {
    return true;
  }
  // A timestamp in the future means a corrupt or clock-skewed record; refetch rather than wait.
  if (meta.lastUpdated > now) {
    return true;
  }
  // Honour the documented 1..1440 range even if settings.json was edited by hand.
  const interval = Math.min(Math.max(minutes, 1), 1440);
  return now - meta.lastUpdated >= interval * 60_000;
}
