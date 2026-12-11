import { BrandMark } from "./Brand";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  asideTitle,
  asideText,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  asideTitle: string;
  asideText: string;
}) {
  return (
    <main className="min-h-screen bg-[#eef3ef] p-3 md:p-5">
      <section className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1440px] overflow-hidden rounded-[28px] border border-white/70 bg-[#fbfcfb] shadow-[0_24px_80px_rgba(31,66,52,0.10)] lg:grid-cols-[1fr_420px] md:min-h-[calc(100vh-40px)]">
        <div className="flex min-h-[calc(100vh-24px)] flex-col px-6 py-6 sm:px-10 md:min-h-[calc(100vh-40px)] md:px-16">
          <BrandMark />

          <div className="flex flex-1 items-center">
            <div className="mx-auto w-full max-w-[430px] py-10">
              <p className="mb-3 text-sm font-semibold text-[#1f6f54]">{eyebrow}</p>
              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#17231f] sm:text-[46px]">
                {title}
              </h1>
              <p className="mt-3 max-w-md text-[15px] leading-7 text-[#68766f]">
                {description}
              </p>
              <div className="mt-8">{children}</div>
            </div>
          </div>
        </div>

        <aside className="relative hidden overflow-hidden bg-[#173f31] p-12 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-28 -top-28 h-72 w-72 rounded-full border-[36px] border-white/[0.035]" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#246249]" />
          <div className="relative z-10 ml-auto h-9 w-9 rounded-full border border-white/20" />
          <div className="relative z-10">
            <div className="mb-6 h-px w-12 bg-[#78b797]" />
            <h2 className="max-w-xs text-3xl font-semibold leading-tight tracking-[-0.03em] text-white">
              {asideTitle}
            </h2>
            <p className="mt-5 max-w-xs text-[15px] leading-7 text-[#c1d4cc]">
              {asideText}
            </p>
          </div>
          <p className="relative z-10 text-xs text-[#91b4a4]">Daybook workspace</p>
        </aside>
      </section>
    </main>
  );
}
