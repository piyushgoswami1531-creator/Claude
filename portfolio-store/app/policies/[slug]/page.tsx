import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { POLICIES } from "@/lib/policies";
import { siteConfig } from "@/lib/siteConfig";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => POLICIES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const policy = POLICIES.find((p) => p.slug === slug);
  return policy ? { title: policy.title, description: policy.intro } : {};
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  const policy = POLICIES.find((p) => p.slug === slug);
  if (!policy) notFound();

  return (
    <article className="container pb-8 pt-6 md:pt-12">
      <div className="max-w-2xl">
        <h1 className="text-4xl leading-tight md:text-5xl">{policy.title}</h1>
        <p className="mt-3 text-base text-ink/80 md:text-lg">{policy.intro}</p>
        {siteConfig.isDemo && <p className="mt-5 rounded-2xl border border-dashed border-primary px-4 py-3 text-[15px] text-ink-deep"><strong>Sample.</strong> Written for a demo store, not legal advice.</p>}
        {policy.sections.map((s) => (
          <section key={s.title} className="mt-10">
            <h2 className="text-2xl">{s.title}</h2>
            <div className="mt-3 space-y-3 text-base leading-relaxed">{s.text.map((t) => <p key={t}>{t}</p>)}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
