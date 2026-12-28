import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import type { Category } from "@/lib/types";

export default function CategoryCards({ categories }: { categories: Category[] }) {
  return (
    <section className="section container">
      <SectionHeading title="Shop by category" href="/shop" linkLabel="All products" />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Reveal as="li" key={c.id} delay={i * 70} className={i === 0 ? "col-span-2 md:col-span-1" : ""}>
            <Link
              href={`/shop/${c.slug}`}
              className="group block h-full overflow-hidden rounded-2xl bg-surface shadow-soft transition-shadow duration-500 hover:shadow-lift"
            >
              <div className={`relative overflow-hidden ${i === 0 ? "aspect-[2/1] md:aspect-square" : "aspect-square"}`}>
                {c.image_url && (
                  <Image
                    src={c.image_url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw"
                    className="object-cover object-[50%_70%] transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-4 md:p-5">
                <h3 className="text-xl leading-tight">{c.name}</h3>
                {c.description && <p className="mt-1 text-sm text-ink/75">{c.description}</p>}
              </div>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
