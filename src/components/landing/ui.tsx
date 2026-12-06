export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "dark",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  tone?: "dark" | "light";
}) {
  const light = tone === "light";

  return (
    <div className="mx-auto max-w-2xl text-center">
      {eyebrow ? (
        <p
          className={`text-xs font-semibold uppercase tracking-[0.18em] ${
            light ? "text-blue-200" : "text-blue-700"
          }`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`mt-3 font-[family-name:var(--font-heading)] text-3xl font-bold leading-tight tracking-tight sm:text-4xl ${
          light ? "text-white" : "text-slate-900"
        }`}
      >
        {title}
      </h2>
      <span
        aria-hidden="true"
        className={`mx-auto mt-5 block h-0.5 w-14 ${
          light ? "bg-blue-300" : "bg-blue-700"
        }`}
      />
      {description ? (
        <p
          className={`mt-5 text-base leading-7 ${
            light ? "text-blue-100" : "text-slate-600"
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
