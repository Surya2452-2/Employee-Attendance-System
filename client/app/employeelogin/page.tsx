"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandMark } from "../components/Brand";
import { apiUrl } from "../lib/api";

export default function EmployeeLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Login failed");
        return;
      }
      if (data.role !== "employee") {
        setError("This account does not have employee access.");
        return;
      }
      localStorage.setItem("token", data.token);
      router.push("/employee-dashboard");
    } catch {
      setError("The server could not be reached. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f3f6f3] text-[#17231f]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] bg-white lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative isolate flex min-h-[310px] flex-col overflow-hidden bg-[#123b32] px-6 py-6 text-white sm:px-10 sm:py-8 lg:min-h-screen lg:px-14 lg:py-10 xl:px-[72px]">
          <div className="pointer-events-none absolute -right-36 -top-32 -z-10 h-[430px] w-[430px] rounded-full border-[1px] border-white/[0.12]" />
          <div className="pointer-events-none absolute -right-24 -top-20 -z-10 h-[330px] w-[330px] rounded-full border-[46px] border-white/[0.035]" />
          <div className="pointer-events-none absolute -bottom-48 -left-36 -z-10 h-[440px] w-[440px] rounded-full bg-[#1b5948]/70 blur-[1px]" />

          <div className="relative z-10 flex items-center justify-between">
            <BrandMark light title="Daybook" subtitle="Employee workspace" />
            <Link href="/" className="hidden rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-emerald-50/75 transition hover:border-white/30 hover:bg-white/[0.06] sm:inline-flex">
              Back to home
            </Link>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center py-10 lg:py-16">
            <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              YOUR WORKDAY, MADE SIMPLE
            </div>
            <h1 className="max-w-[530px] text-[32px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[42px] lg:text-[54px]">
              Good work starts with a clear day.
            </h1>
            <p className="mt-4 max-w-[430px] text-sm leading-6 text-emerald-50/70 sm:text-base sm:leading-7">
              Sign in to keep your attendance, hours, and time away together in one calm, simple workspace.
            </p>

            <div className="mt-8 max-w-[450px] rounded-[22px] border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/10 backdrop-blur-sm sm:mt-10 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100/55">Today at a glance</p>
                  <p className="mt-1 text-sm font-semibold text-white">A little structure goes a long way</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-200/10 text-emerald-200">
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#0c3028]/45 p-3">
                  <p className="text-[10px] text-emerald-100/55">Check in</p>
                  <p className="mt-1.5 text-sm font-semibold text-white">Start focused</p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0c3028]/45 p-3">
                  <p className="text-[10px] text-emerald-100/55">Stay on track</p>
                  <p className="mt-1.5 text-sm font-semibold text-white">See your hours</p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0c3028]/45 p-3">
                  <p className="text-[10px] text-emerald-100/55">Take a break</p>
                  <p className="mt-1.5 text-sm font-semibold text-white">Plan time away</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 hidden items-center justify-between text-[11px] text-emerald-100/45 lg:flex">
            <span>Daybook · Employee workspace</span>
            <span>Thoughtfully designed for your workday</span>
          </div>
        </section>

        <section className="flex min-h-[590px] items-center justify-center px-6 py-12 sm:px-10 lg:min-h-screen lg:px-12 xl:px-16">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 lg:hidden">
              <BrandMark title="Daybook" subtitle="Employee workspace" />
            </div>
            <div className="mb-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#1f6f54]">Employee sign in</p>
              <h2 className="text-[34px] font-semibold tracking-[-0.045em] text-[#17231f] sm:text-[40px]">Welcome back.</h2>
              <p className="mt-3 text-sm leading-6 text-[#748079]">
                Sign in with your work account to continue to your dashboard.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-[#34423b]">Work email</span>
                <div className="group relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center text-[#8b9991] transition group-focus-within:text-[#1f6f54]">
                    <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.7" />
                      <path d="m4 7 8 6 8-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                    className="h-[54px] w-full rounded-[14px] border border-[#e1e8e3] bg-[#fbfcfb] pl-12 pr-4 text-sm text-[#17231f] outline-none transition placeholder:text-[#a2ada6] hover:border-[#cbd8d0] focus:border-[#63a184] focus:bg-white focus:ring-4 focus:ring-[#1f6f54]/[0.08]"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-[#34423b]">Password</span>
                <div className="group relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center text-[#8b9991] transition group-focus-within:text-[#1f6f54]">
                    <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden="true">
                      <rect x="4" y="10" width="16" height="11" rx="3" stroke="currentColor" strokeWidth="1.7" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="h-[54px] w-full rounded-[14px] border border-[#e1e8e3] bg-[#fbfcfb] pl-12 pr-[76px] text-sm text-[#17231f] outline-none transition placeholder:text-[#a2ada6] hover:border-[#cbd8d0] focus:border-[#63a184] focus:bg-white focus:ring-4 focus:ring-[#1f6f54]/[0.08]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#68766f] transition hover:bg-[#edf3ef] hover:text-[#1f6f54] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6f54]/30"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </label>

              {error && (
                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#f0d2cf] bg-[#fff7f6] px-3.5 py-3 text-sm leading-5 text-[#a33a3a]">
                  <svg viewBox="0 0 20 20" fill="none" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
                    <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M10 6.5v4M10 13.5h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#17634d] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(23,99,77,0.18)] transition hover:-translate-y-0.5 hover:bg-[#125440] hover:shadow-[0_14px_28px_rgba(23,99,77,0.23)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1f6f54]/20 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                    Signing you in...
                  </>
                ) : (
                  <>
                    Sign in to your workspace
                    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true">
                      <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </>
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-4">
              <span className="h-px flex-1 bg-[#edf0ed]" />
              <span className="text-[11px] font-medium text-[#a0aaa4]">NEW TO DAYBOOK?</span>
              <span className="h-px flex-1 bg-[#edf0ed]" />
            </div>

            <Link href="/employeesignup" className="flex h-[50px] w-full items-center justify-center rounded-[14px] border border-[#dfe7e1] bg-white text-sm font-semibold text-[#34423b] transition hover:border-[#a9c5b4] hover:bg-[#f8fbf9] hover:text-[#17634d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1f6f54]/10">
              Create an employee account
            </Link>

            <p className="mt-7 text-center text-[11px] leading-5 text-[#9aa59e]">
              By signing in, you agree to use your organization&apos;s attendance workspace responsibly.
            </p>
            <Link href="/" className="mt-5 block text-center text-xs font-semibold text-[#829088] transition hover:text-[#1f6f54] lg:hidden">
              Back to home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
