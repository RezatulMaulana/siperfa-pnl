import { userGuides } from "./landing-data";
import { SectionHeading } from "./ui";

export default function GuidanceSection() {
  return (
    <section
      aria-label="Panduan peran pengguna SIPERFA-PNL"
      className="w-full bg-[#0b1f38] py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1536px] px-5 sm:px-8 lg:px-10 2xl:px-12">
        <SectionHeading
          description="Tugas di dalam sistem disesuaikan dengan peran setiap pengguna."
          eyebrow="Panduan"
          title="Peran dalam penanganan laporan"
          tone="light"
        />

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {userGuides.map(({ icon: Icon, role, title, description }) => (
            <article
              className="h-full rounded-md bg-white p-6 sm:p-7"
              key={role}
            >
              <span className="grid size-11 place-items-center rounded-full bg-blue-50 text-blue-700">
                <Icon aria-hidden="true" size={20} strokeWidth={1.7} />
              </span>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-blue-700">
                {role}
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-heading)] text-lg font-bold tracking-tight text-slate-900">
                {title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
