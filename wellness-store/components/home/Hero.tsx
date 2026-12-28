import Image from "next/image";
import ButtonLink from "@/components/ui/Button";
import { siteConfig } from "@/lib/siteConfig";

export default function Hero() {
  const { hero } = siteConfig;
  return (
    <section className="container pb-6 pt-4 md:pb-10 md:pt-8">
      <div className="grid items-stretch overflow-hidden rounded-3xl bg-surface md:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-10 md:px-12 md:py-20 lg:px-16">
          <h1 className="whitespace-pre-line text-[2.6rem] leading-[1.08] md:text-6xl">{hero.title}</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink/80 md:text-lg">{hero.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 lg:flex-row">
            <ButtonLink href={hero.cta.href}>{hero.cta.label}</ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} variant="outline">{hero.secondaryCta.label}</ButtonLink>
          </div>
        </div>
        <div className="relative aspect-[5/4] md:aspect-auto md:min-h-[520px]">
          <Image src="/placeholders/hero.svg" alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}
