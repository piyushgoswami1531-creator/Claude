import { WhatsAppIcon } from "@/components/ui/icons";
import { orderOnWhatsApp, whatsAppLink, whatsAppNumber, type Enquiry } from "@/lib/whatsapp";

/** Opens WhatsApp with a message about this product. Shows nothing until the owner's number is set. */
export default function WhatsAppButton({ enquiry, compact = false }: { enquiry: Enquiry; compact?: boolean }) {
  if (!orderOnWhatsApp) return null;
  if (!whatsAppNumber) return compact ? null : <p className="rounded-2xl bg-surface p-5 text-base text-ink-deep">Ordering opens soon.</p>;

  const link = { href: whatsAppLink(whatsAppNumber, enquiry), target: "_blank", rel: "noopener noreferrer" };
  const label = enquiry.inStock ? "Order on WhatsApp" : "Ask when it's back";
  if (compact) {
    return (
      <a {...link} aria-label={`${label}: ${enquiry.name}`} className="grid h-12 w-12 place-items-center rounded-full bg-whatsapp text-white shadow-lift transition hover:bg-whatsapp-hover">
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    );
  }
  return (
    <div>
      <a {...link} className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-full bg-whatsapp px-6 text-lg font-medium text-white transition hover:bg-whatsapp-hover">
        <WhatsAppIcon className="h-7 w-7" /> {label}
      </a>
      <p className="mt-3 text-[15px] leading-relaxed text-ink/80">
        WhatsApp opens with your message ready, and you press send. We&apos;ll see your number and reply with the total and how to pay.
      </p>
    </div>
  );
}
