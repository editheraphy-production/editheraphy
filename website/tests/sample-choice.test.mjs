import assert from "node:assert/strict";
import test from "node:test";
import { acceptsSamples, initialSampleChoice } from "../lib/sample-choice.ts";

const studio = { slug: "example-123", availability: "available", editor_logins: [{}] };

test("only available studios with editor access can take named requests", () => {
  assert.equal(acceptsSamples(studio), true);
  assert.equal(acceptsSamples({ ...studio, editor_logins: [] }), false);
  for (const availability of ["busy", "on_leave"]) {
    assert.equal(acceptsSamples({ ...studio, availability }), false);
  }
  assert.equal(acceptsSamples({ ...studio, slug: "match" }), false);
});

test("preselect only exact eligible slugs and never infer an alias or fallback", () => {
  assert.equal(initialSampleChoice(studio.slug, [studio]), studio.slug);
  assert.equal(initialSampleChoice("example", [studio]), "");
  assert.equal(initialSampleChoice(studio.slug, []), "");
  assert.equal(initialSampleChoice(["example", "match"], [studio]), "");
  assert.equal(initialSampleChoice("match", []), "match");
  assert.equal(initialSampleChoice(undefined, []), "match");
});
