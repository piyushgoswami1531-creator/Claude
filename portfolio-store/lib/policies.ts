import { formatPrice } from "@/lib/format";
import { siteConfig } from "@/lib/siteConfig";

const { name, business, contact, shipping } = siteConfig;

/** Sample policies for the demo. They describe what the app really does. Not legal advice. */
export type Policy = { slug: string; title: string; intro: string; sections: { title: string; text: string[] }[] };

const complaints = {
  title: "Questions and complaints",
  text: [
    `Email ${contact.email} first. If that doesn't solve it, write to our grievance officer: ${business.grievanceOfficer.name}, ${business.grievanceOfficer.designation}, ${business.grievanceOfficer.contact}.`,
    "The grievance officer acknowledges complaints within 48 hours and resolves them within one month.",
  ],
};

export const POLICIES: Policy[] = [
  {
    slug: "terms",
    title: "Terms of sale",
    intro: `The agreement between you and ${business.legalName} when you use ${name}.`,
    sections: [
      { title: "Who we are", text: [`${name} is run by ${business.legalName}, ${business.address}. GSTIN: ${business.gstin}.`] },
      {
        title: "Orders and prices",
        text: [
          "Prices are in Indian rupees and include all taxes. Delivery is shown before you pay.",
          "When you go to payment, we hold your items for 30 minutes. The order is confirmed when we receive your payment.",
          "If we can't fulfil a paid order, for example because an item is damaged, we cancel it and refund everything you paid.",
        ],
      },
      { title: "Your account", text: ["You log in with a code sent to your email, so keep your email account safe. Don't share codes. You can delete your account under My orders."] },
      { title: "Law", text: ["Indian law applies. Indian courts have jurisdiction. Nothing here limits your rights under consumer protection law."] },
      complaints,
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    intro: "What we collect, why, and how to have it removed.",
    sections: [
      {
        title: "What we collect",
        text: [
          "While you browse: a cookie that holds your cart, for 30 days.",
          "When you log in: your email address, and cookies that keep you logged in.",
          "When you order: your name, delivery address, phone number, what you bought, and the payment's reference number and status. We never see or store your card or bank details.",
        ],
      },
      { title: "Why we need it", text: ["To take payment, deliver your order, handle refunds and complaints, and keep the sales records the law requires. We don't use it for advertising, and we don't use advertising or analytics trackers."] },
      {
        title: "Who else sees it",
        text: [
          "Only companies that help us run the shop, and only what they need: the hosting company, database company, payment gateway, email service and courier. The courier sees your name, address and phone number, not what you bought.",
          "We share data with authorities only when the law requires it. We never sell it.",
        ],
      },
      {
        title: "How long we keep it",
        text: [
          "Your account and orders stay until you delete your account.",
          "You can delete it yourself under My orders, once open orders and refunds are finished. We then remove your login, saved addresses, and your name, email, phone number and street address from past orders. For tax records we keep what was sold, the date, the amount and the state it went to, for 8 years. Backups are overwritten within 30 days.",
        ],
      },
      { title: "Your rights", text: [`You can ask for a copy of your data, have it corrected or erased, withdraw consent, or name someone to act for you. Email ${contact.email}. If you're not satisfied with our answer, you can complain to the Data Protection Board of India.`] },
      complaints,
    ],
  },
  {
    slug: "returns",
    title: "Returns and refunds",
    intro: "When you can cancel, return or get your money back.",
    sections: [
      { title: "Cancelling", text: [`You can cancel an unpaid order yourself under My orders. To cancel a paid order before it's sent, email ${contact.email} with the order number.`] },
      { title: "Damaged, faulty or wrong items", text: ["Tell us within 7 days of delivery, with the order number and a photo of the parcel or the item in its packaging. We'll replace it or refund you in full, including delivery. "] },
      { title: "Changing your mind", text: ["You can return unused items in their original packaging within 7 days of delivery."] },
      { title: "Refunds", text: ["Refunds go back to the way you paid. We start them within 3 working days of cancelling or accepting a return, and your bank can take a few more days to show the money."] },
      complaints,
    ],
  },
  {
    slug: "shipping",
    title: "Delivery",
    intro: "What it costs, how long it takes and what the parcel looks like.",
    sections: [
      { title: "Cost", text: [`Delivery costs ${formatPrice(shipping.fee)}. It's free when your products come to ${formatPrice(shipping.freeFrom)} or more.`] },
      { title: "Where and when", text: ["We deliver to all of India. Orders are packed within 2 working days and usually arrive 3 to 7 days later."] },
      { title: "Packaging", text: ["Orders go out in recycled card boxes with no plastic filler."] },
      { title: "Tracking", text: ["We email you when your parcel is sent. Tracking details are also under My orders. "] },
      { title: "If it doesn't arrive", text: [`If a parcel is late or returned to us, email ${contact.email}. If it's lost, we'll send it again or refund you in full.`] },
      complaints,
    ],
  },
];
