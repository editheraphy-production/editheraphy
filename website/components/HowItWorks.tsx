const steps = [
  ["Compare portfolios", "Look for the color, contrast and window detail you want in your listings."],
  ["Try a sample", "Share your own photos and style notes. Request a studio or ask us to help you choose."],
  ["Work with your studio", "Approve the sample, then send orders and feedback through Editheraphy. Confirm timing and file requirements for each shoot."],
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="process-title" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
      <h2 id="process-title" className="text-3xl font-bold tracking-tight text-ep-navy">How it works</h2>
      <p className="mt-3 max-w-2xl text-lg text-ep-muted">
        You choose a partner studio. Editheraphy coordinates the editing process, checks quality and manages delivery.
      </p>
      <ol className="mt-9 grid gap-8 md:grid-cols-3">
        {steps.map(([title, detail], index) => (
          <li key={title} className="border-t border-ep-border pt-5">
            <h3 className="text-lg font-bold text-ep-navy">
              <span className="mr-3 text-ep-blue">0{index + 1}</span>{title}
            </h3>
            <p className="mt-2 leading-relaxed text-ep-muted">{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
