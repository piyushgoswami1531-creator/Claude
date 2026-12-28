import { WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { waLink } from "@/lib/whatsapp";
import { FloatingChat } from "./floating-chat";
import { NavLinks, TabBar } from "./nav";
import { ServiceWorker } from "./service-worker";

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const chat = waLink(settings.whatsapp_number, settings.general_message);

  return (
    <div className="flex min-h-dvh flex-col max-md:[--tabbar:calc(3.75rem+env(safe-area-inset-bottom))]">
      <a href="#main" className="btn btn-primary fixed top-2 left-2 z-40 -translate-y-20 focus:translate-y-0">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-paper pt-[env(safe-area-inset-top)]">
        <div className="wrap flex h-14 items-center justify-between gap-6 md:h-16">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 text-lg font-bold tracking-tight">
            <Image src="/icons/icon.svg" alt="" width={28} height={28} unoptimized className="shrink-0" />
            <span className="truncate">{settings.site_name}</span>
          </Link>
          <NavLinks />
        </div>
      </header>

      <main id="main" className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-line pb-[var(--tabbar)]">
        <div className="wrap flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-bold">{settings.site_name}</p>
            <p className="mt-1 max-w-md text-muted">
              Places to stay for students in Kharar, Mohali. Visit in person before you pay any money.
            </p>
          </div>
          {chat && (
            <a href={chat} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline">
              <WhatsappLogoIcon size={22} aria-hidden /> Chat on WhatsApp
            </a>
          )}
        </div>
      </footer>

      {chat && <FloatingChat href={chat} />}
      <TabBar />
      <ServiceWorker />
    </div>
  );
}
