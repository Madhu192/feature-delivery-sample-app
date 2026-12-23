import { test } from "node:test";
import assert from "node:assert/strict";
import { formatLastUpdated } from "../src/formatLastUpdated.js";

test("TC-23: formatter gives identical output for identical input", () => {
  const first = formatLastUpdated("2025-03-12T09:15:00Z", "Europe/London");
  const second = formatLastUpdated("2025-03-12T09:15:00Z", "Europe/London");
  assert.equal(first, second);
  assert.equal(first, "12 Mar 2025");
});

test("TC-24: formatter handles year boundary", () => {
  assert.equal(formatLastUpdated("2024-12-31T23:59:59Z", "UTC"), "31 Dec 2024");
  assert.equal(formatLastUpdated("2025-01-01T00:00:00Z", "UTC"), "1 Jan 2025");
});

// Update this test if the reviewer changes the time zone rule.
test("TC-25: formatter applies the viewer's time zone near midnight", () => {
  // 23:30 UTC on 12 Mar is 08:30 on 13 Mar in Tokyo (UTC+9).
  const ahead = formatLastUpdated("2025-03-12T23:30:00Z", "Asia/Tokyo");
  // 00:30 UTC on 12 Mar is 20:30 on 11 Mar in New York (UTC-4, daylight time).
  const behind = formatLastUpdated("2025-03-12T00:30:00Z", "America/New_York");

  assert.equal(ahead, "13 Mar 2025");
  assert.equal(behind, "11 Mar 2025");

  // No time is shown.
  for (const output of [ahead, behind]) {
    assert.doesNotMatch(output, /\d{1,2}:\d{2}/);
  }
});
