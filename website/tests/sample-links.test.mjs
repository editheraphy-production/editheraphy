import assert from "node:assert/strict";
import test from "node:test";
import { sampleJourneyHref } from "../lib/sample-links.ts";

const current = new URLSearchParams("team=studio-a&utm_source=ad&utm_campaign=one%20two&gclid=a%2Bb&fbclid=f&token=private");

test("carry studio and campaign through a profile to the tracked form", () => {
  assert.match(sampleJourneyHref("/#try-the-editor", current), /^\/\?team=studio-a.*#try-the-editor$/);
  const profile = sampleJourneyHref("/editors/studio-a", current);
  const result = sampleJourneyHref("/samples/request#request", new URL(profile, "https://example.org").searchParams);
  assert.equal(result, "/samples/request?team=studio-a&utm_source=ad&utm_campaign=one+two&gclid=a%2Bb&fbclid=f#request");
});

test("explicit choices and campaign values win, unrelated links stay untouched", () => {
  for (const team of ["match", "studio-b"]) {
    const href = sampleJourneyHref(`/samples/request?team=${team}&utm_source=direct#request`, current);
    const params = new URL(href, "https://example.org").searchParams;
    assert.deepEqual(params.getAll("team"), [team]);
    assert.deepEqual(params.getAll("utm_source"), ["direct"]);
    assert.equal(params.has("token"), false);
  }
  assert.equal(sampleJourneyHref("/order", current), "/order");
});
