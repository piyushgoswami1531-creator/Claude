import "server-only";
import nodemailer from "nodemailer";
import { orderEmail, type EmailOrder, type OutboxRow } from "@/lib/emailText";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/server";

/** Emails need a mail server (SMTP) and a sender address. Until then they wait in the outbox. */
export const isEmailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.EMAIL_FROM);

/**
 * Sends the order emails that are due. Run it with after(), so nobody waits for
 * the mail server. It never throws: what fails is tried again next time.
 */
export async function sendDueEmails() {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY || !isEmailConfigured()) return;
  try {
    const db = createServiceClient();
    const { data: rows, error } = await db.rpc("claim_emails", { p_limit: 10 });
    if (error) throw new Error(error.message);
    if (!rows?.length) return;

    const port = Number(process.env.SMTP_PORT) || 587;
    const mail = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && process.env.SMTP_ALLOW_PLAINTEXT !== "true", // never send customer emails unencrypted
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
    });
    const { data: admins } = await db.from("admins").select("email");

    for (const row of rows as OutboxRow[]) {
      const save = (change: object) => db.from("email_outbox").update(change).eq("id", row.id);
      try {
        const { data: order, error: readError } = await db
          .from("orders")
          .select("id, number, email, status, is_test, total_paise, courier, tracking_number, tracking_url, cancel_reason, order_items (quantity), refunds (id, amount_paise)")
          .eq("id", row.order_id)
          .single();
        if (readError) throw new Error(readError.message);
        const message = orderEmail(row, order as EmailOrder);
        const to = row.kind === "owner_new_order" ? (admins ?? []).map((a) => a.email as string) : order.email && !order.email.endsWith(".invalid") ? [order.email as string] : [];
        // Nothing to say any more, e.g. "sent" was undone, or the account is gone.
        if (message && to.length) await mail.sendMail({ from: process.env.EMAIL_FROM, to, ...message });
        await save({ sent_at: new Date().toISOString(), last_error: null });
      } catch (e) {
        console.error("Sending an email failed:", row.id, e instanceof Error ? e.message : e);
        await save({ last_error: String(e instanceof Error ? e.message : e).slice(0, 300) });
      }
    }
    mail.close();
  } catch (e) {
    console.error("Sending emails failed:", e instanceof Error ? e.message : e);
  }
}
