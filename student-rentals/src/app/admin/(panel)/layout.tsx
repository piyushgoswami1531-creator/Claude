import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { requireAdminPage } from "@/lib/admin";
import { getSettings } from "@/lib/data";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  const { site_name, whatsapp_number } = await getSettings();
  const link = "flex min-h-11 items-center font-medium text-muted hover:text-ink";
  return (
    <>
      <header className="border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="wrap flex flex-wrap items-center gap-x-6 py-1.5">
          <Link href="/admin" className="mr-auto flex min-h-11 items-center font-bold">{site_name} admin</Link>
          <nav aria-label="Admin" className="flex items-center gap-x-5">
            <Link href="/admin" className={link}>Listings</Link>
            <Link href="/admin/settings" className={link}>Settings</Link>
            <a href="/" target="_blank" className={link}>View site</a>
            <form action={logout}><button className={link}>Sign out</button></form>
          </nav>
        </div>
      </header>
      {!whatsapp_number && (
        <p className="bg-accent-soft">
          <span className="wrap block py-3">
            WhatsApp buttons are hidden until you <Link href="/admin/settings" className="font-semibold text-accent underline underline-offset-4">add your number</Link>.
          </span>
        </p>
      )}
      <main className="wrap pt-8 pb-24">{children}</main>
    </>
  );
}
