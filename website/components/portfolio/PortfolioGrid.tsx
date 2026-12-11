"use client";

import Image from "next/image";
import { Maximize2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BeforeAfterSlider } from "@/components/ui/BeforeAfterSlider";
import type { ShowcasePhoto } from "@/lib/portfolio-showcase";

function PhotoCredit({ photo }: { photo: ShowcasePhoto }) {
  return photo.studio ? <span className="rounded-full border border-ep-border bg-ep-surface px-2.5 py-1 text-xs text-ep-muted">{photo.studio}</span> : null;
}

export function PortfolioGrid({ photos }: { photos: ShowcasePhoto[] }) {
  const [category, setCategory] = useState<ShowcasePhoto["category"] | null>(null);
  const [selected, setSelected] = useState<ShowcasePhoto | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categories = [...new Set(photos.map((photo) => photo.category))];
  const visible = category ? photos.filter((photo) => photo.category === category) : photos;

  useEffect(() => {
    if (selected && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [selected]);

  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter portfolio">
        {[null, ...categories].map((filter) => (
          <button key={filter ?? "all"} type="button" aria-pressed={category === filter} onClick={() => setCategory(filter)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue ${category === filter ? "border-ep-navy bg-ep-navy text-white" : "border-ep-border bg-white text-ep-navy hover:border-ep-blue"}`}>
            {filter ?? "All work"}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((photo) => (
          <article key={photo.id} className="overflow-hidden rounded-2xl border border-ep-border bg-white shadow-sm">
            <button type="button" aria-label={`Open ${photo.title}`} onClick={() => setSelected(photo)}
              className="group relative block aspect-[4/3] w-full overflow-hidden bg-ep-surface text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ep-blue">
              <Image src={photo.after} alt={photo.title} fill sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
                unoptimized={!photo.after.startsWith("/")} className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-2 text-xs font-semibold text-white">
                <Maximize2 size={14} aria-hidden="true" /> {photo.before ? "Compare" : "View photo"}
              </span>
            </button>
            <div className="flex flex-wrap items-end justify-between gap-2 p-4">
              <div>
                <p className="text-xs font-semibold text-ep-blue">{photo.category}</p>
                <h3 className="mt-1 font-bold text-ep-navy">{photo.title}</h3>
              </div>
              <PhotoCredit photo={photo} />
            </div>
          </article>
        ))}
      </div>

      <dialog ref={dialog} aria-labelledby="portfolio-photo-title" onClose={() => setSelected(null)}
        className="max-h-[92dvh] w-[min(94vw,64rem)] max-w-none overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/80">
        {selected && (
          <>
            <div className="flex items-center justify-between gap-4 p-4 sm:px-6">
              <div>
                <h2 id="portfolio-photo-title" className="font-bold text-ep-navy sm:text-xl">{selected.title}</h2>
                <p className="text-xs text-ep-muted">{selected.category}</p>
              </div>
              <button type="button" aria-label="Close photo" onClick={() => dialog.current?.close()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ep-surface text-ep-navy hover:bg-ep-blue-50">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {selected.before ? (
              <BeforeAfterSlider key={selected.id} beforeSrc={selected.before} afterSrc={selected.after}
                label={`Compare ${selected.title} before and after`} className="aspect-[4/3] max-h-[72dvh] rounded-none sm:aspect-[16/10]" />
            ) : (
              <div className="relative aspect-[4/3] max-h-[72dvh] bg-slate-950 sm:aspect-[16/10]">
                <Image src={selected.after} alt={selected.title} fill sizes="(min-width: 1024px) 1024px, 94vw"
                  unoptimized={!selected.after.startsWith("/")} className="object-contain" />
              </div>
            )}
            {selected.studio && <div className="p-4 sm:px-6"><PhotoCredit photo={selected} /></div>}
          </>
        )}
      </dialog>
    </>
  );
}
