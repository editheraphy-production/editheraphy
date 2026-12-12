import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { SAMPLE_OFFER, SAMPLE_HDR } from "@/lib/sample-offer";

export function GetStarted() {
  return (
    <section id="get-started" aria-labelledby="sample-offer" className="bg-ep-surface px-5 py-16 text-center">
      <h2 id="sample-offer" className="mx-auto max-w-2xl text-3xl font-bold text-ep-navy">
        {SAMPLE_OFFER}
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-ep-muted">{SAMPLE_HDR}</p>
      <SampleJourneyLink href="/samples/request#request" className="btn-primary mt-6 inline-flex">
        Request a free sample
      </SampleJourneyLink>
    </section>
  );
}
