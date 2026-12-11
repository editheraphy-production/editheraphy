import { FolderOpen, Link2, Users } from "lucide-react";

const STEPS = [
  {
    icon: FolderOpen,
    title: "Open your folder in Drive or Dropbox",
    detail: "Upload your RAW or JPEG files to a single folder.",
  },
  {
    icon: Users,
    title: 'Set sharing to "Anyone with the link"',
    detail: "Right-click the folder → Share → change access to link viewers.",
  },
  {
    icon: Link2,
    title: "Copy the share link",
    detail: "Paste it in the field below — we'll download and edit overnight.",
  },
] as const;

export function DriveLinkHelper() {
  return (
    <div className="rounded-xl border border-ep-border bg-ep-surface p-4">
      <p className="mb-3 text-sm font-semibold text-ep-navy">
        How to share your files
      </p>
      <ol className="space-y-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ep-blue/10 text-sm font-bold text-ep-blue">
                {index + 1}
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-ep-navy">
                  <Icon size={14} className="text-ep-teal" aria-hidden="true" />
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs text-ep-muted">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
