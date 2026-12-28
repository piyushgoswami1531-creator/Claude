export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export type AddressInput = { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };

const text = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);

export function parseAddress(form: FormData): { ok: true; value: AddressInput } | { ok: false; message: string } {
  const value: AddressInput = {
    name: text(form.get("name"), 80),
    // Accepts +91, 0 and spaces, and keeps the ten digits.
    phone: text(form.get("phone"), 20).replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, ""),
    line1: text(form.get("line1"), 120),
    line2: text(form.get("line2"), 120),
    city: text(form.get("city"), 60),
    state: text(form.get("state"), 60),
    pincode: text(form.get("pincode"), 10).replace(/\s/g, ""),
  };
  const message =
    value.name.length < 2 ? "Please enter the name for delivery." :
    !/^[6-9]\d{9}$/.test(value.phone) ? "Please enter a 10-digit Indian mobile number." :
    value.line1.length < 3 ? "Please enter your house number and street." :
    value.city.length < 2 ? "Please enter your city." :
    !STATES.includes(value.state) ? "Please choose your state." :
    !/^[1-9]\d{5}$/.test(value.pincode) ? "Please enter a 6-digit PIN code." : "";
  return message ? { ok: false, message } : { ok: true, value };
}
