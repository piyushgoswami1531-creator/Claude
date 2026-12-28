// Tries to write and read private data as a visitor and as a signed-in non-admin.
// Run against a TEST project only: it creates and deletes one draft listing. See README.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const env = (k) => process.env[k] ?? (console.error(`Missing ${k}`), process.exit(2));
const url = env("NEXT_PUBLIC_SUPABASE_URL");
const key = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const make = () => createClient(url, key, { auth: { persistSession: false } });
const signIn = async (email, password) => {
  const c = make();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign in failed for ${email}: ${error.message}`);
  return c;
};

let failures = 0;
const report = (ok, name, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
};

const admin = await signIn(env("TEST_ADMIN_EMAIL"), env("TEST_ADMIN_PASSWORD"));
const other = await signIn(env("TEST_USER_EMAIL"), env("TEST_USER_PASSWORD"));
const otherId = (await other.auth.getUser()).data.user.id;
const { data: [area] } = await admin.from("areas").select("*").limit(1);
const { data: [college] } = await admin.from("colleges").select("*").limit(1);
const { data: settings } = await admin.from("settings").select("*").single();

const id = randomUUID();
const file = `${id}/${randomUUID()}.jpg`;
const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: "image/jpeg" });
const listing = (over = {}) => ({
  slug: `security-test-${id.slice(0, 8)}`, title: "Security test", description: "", type: "pg", rent: 5000, deposit: 0,
  area_id: area.id, gender: "any", furnishing: "full", sharing: null, amenities: [], house_rules: "",
  available_from: null, map_url: null, photos: [{ path: file, width: 10, height: 10 }],
  is_available: true, is_featured: false, is_published: false, ...over,
});
const save = (c, i, over) => c.rpc("save_listing", { p_id: i, p_listing: listing(over), p_distances: [{ college_id: college.id, distance_km: 1 }] });

try {
  report(!(await save(admin, id)).error, "admin can save a draft");
  report(!(await admin.storage.from("listing-photos").upload(file, jpeg)).error, "admin can upload a photo");

  for (const [who, c] of [["visitor", make()], ["non-admin", other]]) {
    const blocked = async (name, query) => {
      const { data, error } = await query;
      report(Boolean(error) || (Array.isArray(data) && data.length === 0), `${who} cannot ${name}`, JSON.stringify(data));
    };
    const hidden = async (name, query) => {
      const { data } = await query;
      report(!data || data.length === 0, `${who} cannot ${name}`, JSON.stringify(data));
    };

    await hidden("read a draft listing", c.from("listings").select("id").eq("id", id));
    await hidden("read a draft's distances", c.from("listing_colleges").select("*").eq("listing_id", id));
    await hidden("download a draft's photo", c.storage.from("listing-photos").download(file));
    await hidden("list a draft's photos", c.storage.from("listing-photos").list(id));
    await hidden("see who the admin is", c.from("admins").select("*"));

    await blocked("make themselves admin", c.from("admins").insert({ user_id: otherId }).select());
    await blocked("replace the admin", c.from("admins").update({ user_id: otherId }).eq("singleton", true).select());
    await blocked("insert a listing", c.from("listings").insert({ id: randomUUID(), ...listing({ slug: `x-${who}`, is_published: true }) }).select());
    await blocked("update a listing", c.from("listings").update({ rent: 501 }).neq("rent", 0).select());
    await blocked("delete a listing", c.from("listings").delete().eq("id", id).select());
    await blocked("save through the function", save(c, randomUUID(), { slug: `y-${who}`, is_published: true }));
    await blocked("overwrite through the function", save(c, id, { is_published: true }));
    await blocked("change the WhatsApp number", c.from("settings").update({ whatsapp_number: "910000000000" }).eq("id", true).select());
    await blocked("add a second settings row", c.from("settings").insert({ id: false, site_name: "x", message_template: "x", general_message: "x" }).select());
    for (const table of ["colleges", "areas"]) {
      const row = table === "areas" ? { name: `hack ${who}` } : { slug: `hack-${who}`, short_name: "H", name: "Hack" };
      await blocked(`insert into ${table}`, c.from(table).insert(row).select());
      await blocked(`update ${table}`, c.from(table).update({ name: "Hacked" }).neq("name", "").select());
      await blocked(`delete from ${table}`, c.from(table).delete().neq("name", "").select());
    }
    await blocked("insert distances", c.from("listing_colleges").insert({ listing_id: id, college_id: college.id, distance_km: 0 }).select());
    await blocked("update distances", c.from("listing_colleges").update({ distance_km: 0 }).gte("distance_km", 0).select());
    await blocked("delete distances", c.from("listing_colleges").delete().gte("distance_km", 0).select());
    const bucket = c.storage.from("listing-photos");
    await blocked("upload a photo", bucket.upload(`${id}/${randomUUID()}.jpg`, jpeg));
    await blocked("get an upload link", bucket.createSignedUploadUrl(`${id}/${randomUUID()}.jpg`));
    await blocked("replace a photo", bucket.update(file, jpeg));
    await blocked("delete a photo", bucket.remove([file]));
    await blocked("open up the bucket", c.storage.updateBucket("listing-photos", { public: true }));
  }

  const { data: after } = await admin.from("listings").select("rent, is_published").eq("id", id).single();
  report(after?.rent === 5000 && after.is_published === false, "the draft is unchanged after all attempts", JSON.stringify(after));
  const { data: now } = await admin.from("settings").select("*").single();
  report(JSON.stringify(now) === JSON.stringify(settings), "settings are unchanged after all attempts");
  report(!(await admin.storage.from("listing-photos").download(file)).error, "the photo is still there after all attempts");

  await admin.from("listings").update({ is_published: true }).eq("id", id);
  report((await make().from("listings").select("id").eq("id", id)).data?.length === 1, "visitor can read it once published");
  report(!(await make().storage.from("listing-photos").download(file)).error, "visitor can see its photo once published");
} finally {
  await admin.storage.from("listing-photos").remove([file]);
  await admin.from("listings").delete().eq("id", id);
}

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
