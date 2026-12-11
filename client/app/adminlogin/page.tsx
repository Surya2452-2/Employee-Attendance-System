"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "../components/AuthShell";
import { apiUrl } from "../lib/api";

export default function AdminLoginPage() {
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
      if (data.role !== "admin") {
        setError("This account does not have administrator access.");
        return;
      }
      localStorage.setItem("token", data.token);
      router.push("/admindashboard");
    } catch {
      setError("The server could not be reached. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Administrator sign in"
      title="Welcome to operations."
      description="Secure access to attendance records, reports, and employee management."
      asideTitle="One clear view of your team."
      asideText="Review attendance, approve leave, and keep workforce records accurate."
    >
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[#26332e]">Admin email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@company.com"
            required
            autoComplete="email"
            className="h-12 w-full rounded-xl border border-[#dfe6e2] bg-white px-4 text-[15px] text-[#17231f] outline-none transition placeholder:text-[#a1aca6] focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[#26332e]">Password</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-[#dfe6e2] bg-white px-4 pr-12 text-[15px] text-[#17231f] outline-none transition placeholder:text-[#a1aca6] focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-[#68766f] hover:bg-[#f0f4f1]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        {error && (
          <div role="alert" className="rounded-xl border border-[#edcaca] bg-[#fff7f7] px-4 py-3 text-sm text-[#a33a3a]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-xl bg-[#17231f] text-sm font-semibold text-white shadow-[0_10px_24px_rgba(23,35,31,0.16)] transition hover:bg-[#2a3833] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-[#68766f]">
        Administrator access is provisioned by a workspace owner.
      </p>
    </AuthShell>
  );
}
