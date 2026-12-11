"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "../components/AuthShell";
import { apiUrl } from "../lib/api";

export default function EmployeeSignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid work email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/auth/signup"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role: "employee" }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Signup failed");
        return;
      }
      router.push("/employeelogin");
    } catch {
      setError("The server could not be reached. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Create employee account"
      title="Start with Daybook."
      description="Create your account, then sign in to record attendance and manage leave."
      asideTitle="A clearer record of work."
      asideText="Stay aligned with your team without another complicated process."
    >
      <form onSubmit={submit} className="space-y-4">
        {[
          { label: "Full name", value: name, set: setName, type: "text", placeholder: "Your name", auto: "name" },
          { label: "Work email", value: email, set: setEmail, type: "email", placeholder: "name@company.com", auto: "email" },
          { label: "Password", value: password, set: setPassword, type: "password", placeholder: "At least 8 characters", auto: "new-password" },
        ].map((field) => (
          <label key={field.label} className="block">
            <span className="mb-2 block text-sm font-semibold text-[#26332e]">{field.label}</span>
            <input
              type={field.type}
              value={field.value}
              onChange={(event) => field.set(event.target.value)}
              placeholder={field.placeholder}
              required
              autoComplete={field.auto}
              className="h-12 w-full rounded-xl border border-[#dfe6e2] bg-white px-4 text-[15px] text-[#17231f] outline-none transition placeholder:text-[#a1aca6] focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
            />
          </label>
        ))}

        {error && (
          <div role="alert" className="rounded-xl border border-[#edcaca] bg-[#fff7f7] px-4 py-3 text-sm text-[#a33a3a]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-xl bg-[#1f6f54] text-sm font-semibold text-white shadow-[0_10px_24px_rgba(31,111,84,0.20)] transition hover:bg-[#195c46] disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className="mt-7 text-center text-sm text-[#68766f]">
        Already registered?{" "}
        <button onClick={() => router.push("/employeelogin")} className="font-semibold text-[#1f6f54] hover:underline">
          Sign in
        </button>
      </p>
    </AuthShell>
  );
}
