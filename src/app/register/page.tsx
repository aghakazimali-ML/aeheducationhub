import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/components/cards";
import { RegisterForm } from "@/components/forms";

export const metadata: Metadata = { title: "Register", description: "Register for an AEH Education Hub course or workshop. An admin approves your registration and creates your student account.", alternates: { canonical: "/register" } };

export default function RegisterPage() {
  return (
    <>
      <PageBanner title="Student Registration" text="Register for a course or workshop. Our team confirms your seat, and an admin creates your student account so you can log in to your portal." />
      <section className="section">
        <div className="container">
          <Suspense fallback={<div className="card form-card"><p className="muted">Loading form…</p></div>}>
            <RegisterForm />
          </Suspense>
        </div>
      </section>
    </>
  );
}
