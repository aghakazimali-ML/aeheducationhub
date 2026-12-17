import type { Metadata } from "next";
import { PageBanner } from "@/components/cards";
import { ContactInfo } from "@/components/ContactInfo";
import { ContactForm } from "@/components/forms";

export const metadata: Metadata = { title: "Contact Us", description: "Contact AEH Education Hub by phone, WhatsApp, email or Instagram, or send us a message.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
      <PageBanner title="Contact Us" text="Have questions? We're here to help!" />
      <section className="section">
        <div className="container"><div className="contact-grid"><ContactInfo /><ContactForm /></div></div>
      </section>
    </>
  );
}
