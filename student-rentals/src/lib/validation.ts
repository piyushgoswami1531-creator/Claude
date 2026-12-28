import { AMENITIES, FURNISHINGS, GENDERS, SHARINGS, TYPES, isKey } from "./options";
import type { Photo } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
export const PHOTO_FILE = /^[0-9a-f-]{36}\.jpg$/;
const DEMO_PHOTO = /^\/demo\/[a-z0-9-]+\.jpg$/;
export const MAX_PHOTOS = 20;

export type Errors = Record<string, string>;
export type Checked<T> = { ok: true; data: T } | { ok: false; errors: Errors };

/** What the listing form holds. Numbers stay as text until they are checked. */
export type ListingForm = {
  title: string; description: string; type: string; rent: string; deposit: string; area_id: string;
  gender: string; furnishing: string; sharing: string; amenities: string[]; house_rules: string;
  available_from: string; map_url: string; photos: Photo[]; distances: Record<string, string>;
  is_available: boolean; is_featured: boolean; is_published: boolean;
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const whole = (v: unknown) => (/^\d{1,8}$/.test(text(v)) ? Number(text(v)) : NaN);

/** Runs in the form for quick feedback and again on the server, where it counts. */
export function checkListing(id: string, form: ListingForm) {
  const errors: Errors = {};
  const raw = (form ?? {}) as Partial<Record<keyof ListingForm, unknown>>;
  const title = text(raw.title);
  const description = text(raw.description);
  const house_rules = text(raw.house_rules);
  const rent = whole(raw.rent);
  const deposit = text(raw.deposit) === "" ? 0 : whole(raw.deposit);
  const map_url = text(raw.map_url);
  const available_from = text(raw.available_from);

  if (title.length < 5 || title.length > 100) errors.title = "Write a title of 5 to 100 characters.";
  if (description.length > 3000) errors.description = "Keep the description under 3,000 characters.";
  if (house_rules.length > 2000) errors.house_rules = "Keep the rules under 2,000 characters.";
  if (!isKey(TYPES, raw.type)) errors.type = "Choose a type.";
  if (!(rent >= 500 && rent <= 500000)) errors.rent = "Enter a rent from 500 to 5,00,000, digits only.";
  if (!(deposit >= 0 && deposit <= 2000000)) errors.deposit = "Enter a deposit up to 20,00,000, digits only.";
  if (!isUuid(raw.area_id)) errors.area_id = "Choose an area.";
  if (!isKey(GENDERS, raw.gender)) errors.gender = "Choose who can stay.";
  if (!isKey(FURNISHINGS, raw.furnishing)) errors.furnishing = "Choose the furnishing.";
  if (raw.sharing && !isKey(SHARINGS, raw.sharing)) errors.sharing = "Choose the sharing.";
  if (available_from && !/^\d{4}-\d{2}-\d{2}$/.test(available_from)) errors.available_from = "Choose a valid date.";
  if (map_url && (!/^https:\/\/\S+$/.test(map_url) || !URL.canParse(map_url) || map_url.length > 1000))
    errors.map_url = "Paste a full link that starts with https://";

  const amenities = (Array.isArray(raw.amenities) ? raw.amenities : []).filter((a): a is string => isKey(AMENITIES, a));

  const photos: Photo[] = [];
  for (const p of Array.isArray(raw.photos) ? (raw.photos as Partial<Photo>[]) : []) {
    const path = typeof p?.path === "string" ? p.path : "";
    const [folder, file, ...more] = path.split("/");
    const uploaded = folder === id && PHOTO_FILE.test(file ?? "") && more.length === 0;
    const { width, height } = p ?? {};
    if ((uploaded || DEMO_PHOTO.test(path)) && Number.isInteger(width) && Number.isInteger(height) && width! > 0 && height! > 0)
      photos.push({ path, width: width!, height: height! });
    else errors.photos = "One of the photos is not valid. Remove it and add it again.";
  }
  if (photos.length > MAX_PHOTOS) errors.photos = `Use up to ${MAX_PHOTOS} photos.`;
  if (raw.is_published === true && photos.length === 0) errors.photos = "Add at least one photo before publishing.";

  const distances: { college_id: string; distance_km: number }[] = [];
  for (const [college_id, value] of Object.entries((raw.distances ?? {}) as Record<string, unknown>)) {
    if (text(value) === "") continue;
    const n = /^\d{1,3}(\.\d+)?$/.test(text(value)) ? Number(text(value)) : NaN;
    if (!isUuid(college_id) || !(n >= 0 && n <= 100)) errors[`distance-${college_id}`] = "Enter km, for example 1.5";
    else distances.push({ college_id, distance_km: Math.round(n * 10) / 10 });
  }

  if (Object.keys(errors).length) return { ok: false as const, errors };
  return {
    ok: true as const,
    data: {
      listing: {
        title, description, house_rules, rent, deposit, amenities, photos,
        type: raw.type as string, area_id: raw.area_id as string, gender: raw.gender as string,
        furnishing: raw.furnishing as string, sharing: (raw.sharing as string) || null,
        map_url: map_url || null, available_from: available_from || null,
        is_available: raw.is_available === true, is_featured: raw.is_featured === true, is_published: raw.is_published === true,
      },
      distances,
    },
  };
}

export type SettingsForm = {
  site_name: string; whatsapp_number: string; message_template: string; general_message: string; nearby_km: string;
};

export function checkSettings(form: SettingsForm): Checked<Omit<SettingsForm, "nearby_km"> & { nearby_km: number }> {
  const errors: Errors = {};
  const site_name = text(form?.site_name);
  let whatsapp_number = text(form?.whatsapp_number).replace(/[\s()+-]/g, "");
  if (/^[6-9]\d{9}$/.test(whatsapp_number)) whatsapp_number = `91${whatsapp_number}`; // A plain Indian mobile number.
  const message_template = text(form?.message_template);
  const general_message = text(form?.general_message);
  const nearby_km = Number(text(form?.nearby_km));

  if (!site_name || site_name.length > 60) errors.site_name = "Enter a name of up to 60 characters.";
  if (whatsapp_number && !/^[1-9]\d{9,14}$/.test(whatsapp_number))
    errors.whatsapp_number = "Enter the number with country code, for example 91 then 10 digits.";
  if (!message_template || message_template.length > 1000) errors.message_template = "Write a message of up to 1,000 characters.";
  else if (!message_template.includes("{url}")) errors.message_template = "Keep {url} in the message so you know which place it is about.";
  if (!general_message || general_message.length > 500) errors.general_message = "Write a message of up to 500 characters.";
  if (!(nearby_km > 0 && nearby_km <= 50)) errors.nearby_km = "Enter a distance from 0.1 to 50 km.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { site_name, whatsapp_number, message_template, general_message, nearby_km: Math.max(0.1, Math.round(nearby_km * 10) / 10) } };
}
