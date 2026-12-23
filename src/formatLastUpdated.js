/**
 * Format options for the "Last updated" date on task cards.
 *
 * Proposed default: an absolute date such as "12 Mar 2025", with no time.
 * The format and time zone rule are still an open question for the reviewer;
 * change them here and every caller picks up the new format.
 */
export const LAST_UPDATED_FORMAT = Object.freeze({
  locale: "en-GB",
  options: Object.freeze({
    day: "numeric",
    month: "short",
    year: "numeric",
  }),
});

/**
 * Formats a UTC ISO 8601 timestamp as a "Last updated" date.
 *
 * @param {string} isoUtc UTC timestamp, e.g. "2025-03-12T09:15:00Z".
 * @param {string} timeZone IANA time zone of the viewer. Callers pass
 *   `Intl.DateTimeFormat().resolvedOptions().timeZone`.
 * @returns {string} The date in the viewer's time zone, e.g. "12 Mar 2025".
 * @throws {RangeError} If `isoUtc` is not a valid date or `timeZone` is unknown.
 */
export function formatLastUpdated(isoUtc, timeZone) {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Invalid timestamp: ${isoUtc}`);
  }
  return new Intl.DateTimeFormat(LAST_UPDATED_FORMAT.locale, {
    ...LAST_UPDATED_FORMAT.options,
    timeZone,
  }).format(date);
}
