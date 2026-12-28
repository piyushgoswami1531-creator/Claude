import type { Metadata } from "next";
import PromiseStrip from "@/components/home/PromiseStrip";
import ButtonLink from "@/components/ui/Button";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Privacy promise", description: siteConfig.about.short };

export default function AboutPage() {
  return (
    <div className="container pb-8 pt-6 md:pt-12">
      <div className="max-w-2xl">
        <h1 className="text-4xl leading-tight md:text-5xl">{siteConfig.about.short}</h1>
        <div className="mt-6 space-y-4 text-base leading-relaxed text-ink/80 md:text-lg">
          {siteConfig.about.story.map((p) => <p key={p}>{p}</p>)}
        </div>
      </div>
      <h2 className="mb-6 mt-14 text-3xl">What you can expect</h2>
      <PromiseStrip />
      <ButtonLink href="/shop" className="mt-10">Shop the range</ButtonLink>
    </div>
  );
}
