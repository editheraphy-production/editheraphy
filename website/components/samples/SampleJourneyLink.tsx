"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { sampleJourneyHref } from "@/lib/sample-links";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

function WithAttribution({ href, ...props }: Props) {
  const params = useSearchParams();
  return <Link {...props} href={sampleJourneyHref(href, params)} />;
}

export function SampleJourneyLink(props: Props) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <WithAttribution {...props} />
    </Suspense>
  );
}
