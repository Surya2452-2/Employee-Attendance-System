"use client";

import { useRouter } from "next/navigation";
import { BrandMark } from "./components/Brand";

export default function WelcomePage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#eef3ef] p-3 md:p-5">
      <section className="mx-auto flex min-h-[calc(100vh-24px)] max-w-[1440px] overflow-hidden rounded-[28px] border border-white/70 bg-[#fbfcfb] shadow-[0_24px_80px_rgba(31,66,52,0.12)] md:min-h-[calc(100vh-40px)]">
        <div className="relative hidden w-[58%] flex-col justify-between overflow-hidden bg-[#173f31] p-12 lg:flex xl:p-16">
          <div className="absolute -left-28 -top-28 h-80 w-80 rounded-full border-[44px] border-white/[0.035]" />
          <div className="absolute -bottom-32 right-[-80px] h-[420px] w-[420px] rounded-full bg-[#2a6651]" />
          <BrandMark light />

          <div className="relative z-10 max-w-xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#a8cbbd]">
              Attendance workspace
            </p>
            <h1 className="max-w-[620px] text-5xl font-semibold leading-[1.08] tracking-[-0.04em] text-white xl:text-6xl">
              Every workday,
              <br />
              accounted for.
            </h1>
            <p className="mt-7 max-w-md text-lg leading-8 text-[#c7d9d1]">
              A calm, focused way for teams to track time, review attendance, and stay in sync.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-3 text-sm text-[#a8cbbd]">
            <span className="h-2 w-2 rounded-full bg-[#71c49d]" />
            Secure workspace
          </div>
        </div>

        <div className="flex w-full items-center justify-center px-6 py-10 lg:w-[42%]">
          <div className="w-full max-w-[390px]">
            <div className="mb-12 lg:hidden">
              <BrandMark />
            </div>
            <p className="mb-3 text-sm font-semibold text-[#1f6f54]">Welcome back</p>
            <h2 className="text-4xl font-semibold tracking-[-0.04em] text-[#17231f]">
              Choose a workspace
            </h2>
            <p className="mt-3 text-[15px] leading-7 text-[#68766f]">
              Sign in to continue to your attendance workspace.
            </p>

            <div className="mt-9 space-y-3">
              <button
                onClick={() => router.push("/employeelogin")}
                className="group flex w-full items-center justify-between rounded-2xl border border-[#dfe7e2] bg-white px-5 py-4 text-left shadow-[0_8px_24px_rgba(31,66,52,0.06)] transition hover:-translate-y-0.5 hover:border-[#b5c9bf] hover:shadow-[0_14px_32px_rgba(31,66,52,0.10)]"
              >
                <span>
                  <span className="block text-[15px] font-semibold text-[#17231f]">Employee</span>
                  <span className="mt-1 block text-sm text-[#68766f]">Track attendance and leave</span>
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf5f1] text-[#1f6f54] transition group-hover:bg-[#1f6f54] group-hover:text-white">
                  <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>

              <button
                onClick={() => router.push("/adminlogin")}
                className="group flex w-full items-center justify-between rounded-2xl border border-[#dfe7e2] bg-white px-5 py-4 text-left shadow-[0_8px_24px_rgba(31,66,52,0.06)] transition hover:-translate-y-0.5 hover:border-[#b5c9bf] hover:shadow-[0_14px_32px_rgba(31,66,52,0.10)]"
              >
                <span>
                  <span className="block text-[15px] font-semibold text-[#17231f]">Administrator</span>
                  <span className="mt-1 block text-sm text-[#68766f]">Manage people and reports</span>
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#17231f] text-white transition group-hover:bg-[#1f6f54]">
                  <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </div>

            <p className="mt-10 text-xs text-[#98a39e]">
              Daybook Attendance System
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
