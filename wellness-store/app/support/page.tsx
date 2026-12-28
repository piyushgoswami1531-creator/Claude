import type { Metadata } from "next";
import Faq from "@/components/support/Faq";
import { MailIcon, PhoneIcon } from "@/components/ui/icons";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Support",
  description: `Contact ${siteConfig.name}, and answers about packaging, privacy and orders.`,
};

export default function SupportPage() {
  const { contact, business } = siteConfig;
  const card = "flex min-h-[88px] items-center gap-4 rounded-3xl border border-surface-strong bg-surface px-6 py-5 transition-colors hover:border-accent";
  const details = [
    ["Business", business.legalName],
    ["Address", business.address],
    ["GSTIN", business.gstin],
    ["Grievance officer", `${business.grievanceOfficer.name}, ${business.grievanceOfficer.designation}`],
    ["Grievance contact", business.grievanceOfficer.contact],
  ];

  return (
    <div className="container pb-8 pt-6 md:pt-12">
      <h1 className="text-4xl leading-tight md:text-5xl">How can we help?</h1>
      <p className="mt-3 text-base text-ink/80 md:text-lg">We answer {contact.hours}.</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 md:gap-4">
        <a href={`mailto:${contact.email}`} className={card}>
          <MailIcon className="h-6 w-6 shrink-0 text-primary" />
          <span><span className="block text-lg font-semibold text-ink-deep">Email us</span><span className="block break-all text-[15px]">{contact.email}</span></span>
        </a>
        <a href={`tel:${contact.phoneTel}`} className={card}>
          <PhoneIcon className="h-6 w-6 shrink-0 text-primary" />
          <span><span className="block text-lg font-semibold text-ink-deep">Call us</span><span className="block text-[15px]">{contact.phoneDisplay}</span></span>
        </a>
      </div>

      <section className="mt-14 grid gap-6 md:grid-cols-[1fr_2fr] md:gap-10" aria-labelledby="faq">
        <h2 id="faq" className="text-3xl">Common questions</h2>
        <Faq items={siteConfig.faq} />
      </section>

      <section className="mt-14 grid gap-6 md:grid-cols-[1fr_2fr] md:gap-10" aria-labelledby="business">
        <h2 id="business" className="text-3xl">Business details</h2>
        <dl className="divide-y divide-surface-strong border-y border-surface-strong">
          {details.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr]">
              <dt className="text-ink/75">{k}</dt>
              <dd className="text-ink-deep">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
