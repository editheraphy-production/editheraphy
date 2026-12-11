interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
}: SectionHeaderProps) {
  return (
    <div
      className={
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"
      }
    >
      {eyebrow ? <p className="ep-label justify-center">{eyebrow}</p> : null}
      <h2
        className="mt-3 font-bold text-ep-navy"
        style={{ fontSize: "var(--type-h2)" }}
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-3 text-base text-ep-muted">{description}</p>
      ) : null}
    </div>
  );
}
