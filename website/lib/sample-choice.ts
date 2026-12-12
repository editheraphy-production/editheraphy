export function acceptsSamples(studio: {
  slug: string;
  availability: string;
  editor_logins: unknown[];
}) {
  return studio.slug !== "match" && studio.availability === "available" && studio.editor_logins.length > 0;
}

// A missing or stale named preference requires an explicit new choice.
export function initialSampleChoice(requested: string | string[] | undefined, eligible: { slug: string }[]) {
  if (requested === undefined || requested === "match") return "match";
  return eligible.find(({ slug }) => slug === requested)?.slug ?? "";
}
