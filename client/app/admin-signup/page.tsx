"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "../components/AuthShell";

export default function AdminSignupPage() {
  const router = useRouter();

  return (
    <AuthShell
      eyebrow="Administrator access"
      title="Accounts are provisioned."
      description="Public administrator registration is disabled to keep workforce access secure."
      asideTitle="Controlled access protects the workspace."
      asideText="Ask an existing administrator or workspace owner to add and activate your account."
    >
      <div role="alert" className="rounded-2xl border border-[#dfe6e2] bg-white p-5">
        <p className="text-sm font-semibold text-[#34443e]">No public admin signup</p>
        <p className="mt-2 text-sm leading-6 text-[#68766f]">
          Your access must be created or approved by an existing workspace administrator.
        </p>
      </div>
      <button
        type="button"
        onClick={() => router.push("/adminlogin")}
        className="mt-5 h-12 w-full rounded-xl bg-[#17231f] text-sm font-semibold text-white transition hover:bg-[#2a3833]"
      >
        Return to administrator sign in
      </button>
    </AuthShell>
  );
}
