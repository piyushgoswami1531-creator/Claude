import { formatPrice } from "@/lib/format";
import { siteConfig } from "@/lib/siteConfig";
import { orderOnWhatsApp } from "@/lib/whatsapp";

const { name, business, contact, minimumAge, shipping } = siteConfig;

/**
 * DRAFTS, not legal advice. They describe what the app really does, so if the
 * code changes, check them again. [Square brackets] are decisions for the
 * business. After a lawyer has checked them, set `policiesReviewed` in siteConfig.
 */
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
      { title: `Adults only`, text: [`You must be ${minimumAge} or older to browse or buy. We ask when you arrive and again ${orderOnWhatsApp ? "in your order message" : "at checkout"}. If we find out that a buyer is under ${minimumAge}, we cancel the order and refund it.`] },
      {
        title: "Orders and prices",
        text: orderOnWhatsApp ? [
          "Prices are in Indian rupees and include all taxes.",
          "Your WhatsApp message is a request, not yet an order. We reply with the total, including delivery, and how to pay. The order is confirmed when we tell you we've received your payment.",
          "If we can't fulfil a paid order, for example because an item is damaged, we cancel it and refund everything you paid.",
        ] : [
          "Prices are in Indian rupees and include all taxes. Delivery is shown before you pay.",
          "When you go to payment, we hold your items for 30 minutes. The order is confirmed when we receive your payment.",
          "If we can't fulfil a paid order, for example because an item is damaged, we cancel it and refund everything you paid.",
        ],
      },
      { title: "Using products", text: ["Read the instructions on the pack before use. Product pages describe what an item is and what it's made of. They aren't medical advice."] },
      ...(orderOnWhatsApp ? [] : [{ title: "Your account", text: ["You log in with a code sent to your email, so keep your email account safe. Don't share codes. You can delete your account under My orders."] }]),
      { title: "Law", text: ["Indian law applies. Courts in [City] have jurisdiction. Nothing here limits your rights under consumer protection law."] },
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
        text: orderOnWhatsApp ? [
          "While you browse: a cookie that remembers you confirmed your age, for 30 days.",
          "When you order on WhatsApp: your phone number, your WhatsApp name and photo, the chat, your delivery address, what you bought, and proof of your payment.",
        ] : [
          "While you browse: a cookie that remembers you confirmed your age and a cookie that holds your cart. Each lasts 30 days.",
          "When you log in: your email address, and cookies that keep you logged in.",
          "When you order: your name, delivery address, phone number, what you bought, when you confirmed your age, and the payment's reference number and status. We never see or store your card or bank details.",
        ],
      },
      { title: "Why we need it", text: ["To take payment, deliver your order, handle refunds and complaints, and keep the sales records the law requires. We don't use it for advertising, and we don't use advertising or analytics trackers."] },
      {
        title: "Who else sees it",
        text: [
          ...(orderOnWhatsApp ? ["Orders go through WhatsApp, which is run by Meta under its own privacy policy. We don't pass your details to it beyond the chat itself."] : []),
          "Only companies that help us run the shop, and only what they need: [hosting company], [database company, country where data is stored], [payment gateway], [email service] and [courier]. The courier sees your name, address and phone number, not what you bought.",
          "We share data with authorities only when the law requires it. We never sell it.",
        ],
      },
      {
        title: "How long we keep it",
        text: orderOnWhatsApp ? [
          `We delete order chats [number] days after delivery. You can ask us to delete yours sooner by emailing ${contact.email}. For tax records we keep what was sold, the date, the amount and the state it went to, for [number] years.`,
        ] : [
          "Your account and orders stay until you delete your account.",
          "You can delete it yourself under My orders, once open orders and refunds are finished. We then remove your login, saved addresses, and your name, email, phone number and street address from past orders. For tax records we keep what was sold, the date, the amount and the state it went to, for [number] years. Backups are overwritten within [number] days.",
        ],
      },
      { title: "Your rights", text: [`You can ask for a copy of your data, have it corrected or erased, withdraw consent, or name someone to act for you. Email ${contact.email}. If you're not satisfied with our answer, you can complain to the Data Protection Board of India.`] },
      { title: "Children", text: [`This shop is not for anyone under ${minimumAge}, and we don't knowingly keep their data.`] },
      complaints,
    ],
  },
  {
    slug: "returns",
    title: "Returns and refunds",
    intro: "When you can cancel, return or get your money back.",
    sections: [
      { title: "Cancelling", text: [orderOnWhatsApp
        ? "Message us on WhatsApp before your order is sent, and we'll cancel it and refund what you paid."
        : `You can cancel an unpaid order yourself under My orders. To cancel a paid order before it's sent, email ${contact.email} with the order number.`] },
      { title: "Damaged, faulty or wrong items", text: [`Tell us within [number] days of delivery, with ${orderOnWhatsApp ? "your order details" : "the order number"} and a photo of the parcel or the item in its packaging. We'll replace it or refund you in full, including delivery. This applies to opened items too.`] },
      { title: "Changing your mind", text: ["[Decide: unopened items with the seal intact can be returned within X days, or no change-of-mind returns.] For hygiene reasons, we can't take back opened personal care products unless they're faulty."] },
      { title: "Refunds", text: ["Refunds go back to the way you paid. We start them within [number] working days of cancelling or accepting a return, and your bank can take a few more days to show the money."] },
      complaints,
    ],
  },
  {
    slug: "shipping",
    title: "Delivery",
    intro: "What it costs, how long it takes and what the parcel looks like.",
    sections: [
      { title: "Cost", text: [`Delivery costs ${formatPrice(shipping.fee)}. It's free when your products come to ${formatPrice(shipping.freeFrom)} or more.`] },
      { title: "Where and when", text: ["We deliver to [all of India / list of states]. Orders are packed within [number] working days and usually arrive [number] to [number] days later."] },
      { title: "Packaging", text: ["Orders go out in an unmarked box with a neutral sender name. Nothing on the outside says what's inside."] },
      { title: "Tracking", text: [orderOnWhatsApp
        ? "We message you on WhatsApp when your parcel is sent, with the tracking details."
        : "We email you when your parcel is sent. Tracking details are also under My orders. Our emails never name the products."] },
      { title: "If it doesn't arrive", text: [`If a parcel is late or returned to us, email ${contact.email}. If it's lost, we'll send it again or refund you in full.`] },
      complaints,
    ],
  },
];
