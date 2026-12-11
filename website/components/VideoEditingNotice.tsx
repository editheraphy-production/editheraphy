import { Clapperboard } from "lucide-react";
import { VIDEO_WALKTHROUGH_LAUNCH_COPY } from "@/lib/pricing";

export function VideoEditingNotice() {
  return (
    <article className="rounded-2xl border border-ep-border bg-gradient-to-br from-ep-blue-50 to-white p-5 shadow-sm sm:p-7">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ep-navy text-white">
          <Clapperboard size={22} aria-hidden="true" />
        </span>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">In training · Launching soon</span>
      </div>
      <h2 className="text-xl font-bold text-ep-navy sm:text-2xl">Real Estate Video Editing</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ep-muted">{VIDEO_WALKTHROUGH_LAUNCH_COPY}</p>
    </article>
  );
}
