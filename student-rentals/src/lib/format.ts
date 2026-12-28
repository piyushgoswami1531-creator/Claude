const inr = new Intl.NumberFormat("en-IN");
export const rupees = (n: number) => `₹${inr.format(n)}`;
export const amount = (n: number) => inr.format(n);

export const km = (n: number) => `${Number(n)} km`;

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const longDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

/** Today's date in India as YYYY-MM-DD. */
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}
