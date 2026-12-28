"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";
import { checkSettings, type Errors, type SettingsForm } from "@/lib/validation";
import { listingMessage } from "@/lib/whatsapp";
import { Field, focusFirstError } from "./field";

export function SettingsEditor({ settings }: { settings: Settings }) {
  const [form, setForm] = useState<SettingsForm>({ ...settings, nearby_km: String(settings.nearby_km) });
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState({ ok: true, text: "" });
  const [saving, start] = useTransition();
  const bind = (key: keyof SettingsForm) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm({ ...form, [key]: e.target.value });
      setMessage({ ok: true, text: "" });
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const checked = checkSettings(form);
    setErrors(checked.ok ? {} : checked.errors);
    if (!checked.ok) {
      setMessage({ ok: false, text: "Some fields need fixing." });
      focusFirstError();
      return;
    }
    start(async () => {
      const res = await saveSettings(form).catch(() => ({ ok: false as const, message: "Saving failed. Check your connection.", errors: undefined }));
      if (res.ok) {
        setForm({ ...checked.data, nearby_km: String(checked.data.nearby_km) });
        setMessage({ ok: true, text: "Saved." });
      } else {
        setErrors(res.errors ?? {});
        setMessage({ ok: false, text: res.message });
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid grid-cols-1 gap-5">
      <Field id="site_name" label="Site name" errors={errors}>{(p) => <input {...p} {...bind("site_name")} maxLength={60} />}</Field>
      <Field id="whatsapp_number" label="WhatsApp number" hint="With country code. A 10-digit Indian number gets 91 added." errors={errors}>
        {(p) => <input {...p} {...bind("whatsapp_number")} type="tel" inputMode="tel" autoComplete="off" />}
      </Field>
      <Field id="message_template" label="Message for a listing" hint="These are filled in for you: {title} {area} {rent} {url}" errors={errors}>
        {(p) => <textarea {...p} {...bind("message_template")} rows={4} maxLength={1000} />}
      </Field>
      <div className="rounded-card bg-accent-soft p-4">
        <p className="text-sm font-semibold">Preview</p>
        <p className="mt-1 break-words whitespace-pre-line">{listingMessage(form.message_template, { title: "Sample Room", rent: 7500, slug: "sample-room", area: { name: "Gharuan" } })}</p>
      </div>
      <Field id="general_message" label="General message" hint="Used by the floating button." errors={errors}>
        {(p) => <textarea {...p} {...bind("general_message")} rows={2} maxLength={500} />}
      </Field>
      <Field id="nearby_km" label="Nearby distance (km)" hint="Places within this distance show up when someone picks a college." errors={errors}>
        {(p) => <input {...p} {...bind("nearby_km")} inputMode="decimal" autoComplete="off" className="field max-w-32" />}
      </Field>
      <div className="flex items-center gap-4">
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving" : "Save settings"}</button>
        <p role="status" className={`font-medium ${message.ok ? "text-accent" : "text-danger"}`}>{message.text}</p>
      </div>
    </form>
  );
}
