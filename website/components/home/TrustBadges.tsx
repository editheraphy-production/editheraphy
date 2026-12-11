import { type FC } from "react";
import { Clock, ShieldCheck, Star, Headphones } from "lucide-react";

const badges = [
  { icon: Clock, label: "24-Hour Delivery", sub: "Guaranteed SLA" },
  {
    icon: ShieldCheck,
    label: "Consistent Quality",
    sub: "Dedicated editor team",
  },
  { icon: Star, label: "4.9 / 5 Rating", sub: "From verified clients" },
  { icon: Headphones, label: "Direct Support", sub: "WhatsApp & email" },
];

export const TrustBadges: FC = () => (
  <section className="border-y border-ep-border bg-white px-6 py-10">
    <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
      {badges.map(({ icon: Icon, label, sub }) => (
        <div
          key={label}
          className="flex flex-col items-center gap-2 p-4 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ep-teal/10">
            <Icon className="h-5 w-5 text-ep-teal" aria-hidden />
          </div>
          <p className="text-sm font-semibold text-ep-navy">{label}</p>
          <p className="text-xs text-ep-muted">{sub}</p>
        </div>
      ))}
    </div>
  </section>
);
