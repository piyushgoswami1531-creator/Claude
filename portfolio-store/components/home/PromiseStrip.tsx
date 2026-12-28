import { BoxIcon, LockIcon, SearchIcon } from "@/components/ui/icons";
import { siteConfig } from "@/lib/siteConfig";

const ICONS = [BoxIcon, LockIcon, SearchIcon];

export default function PromiseStrip() {
  return (
    <ul className="grid gap-8 border-y border-surface-strong py-10 md:grid-cols-3 md:gap-10">
      {siteConfig.promises.map((p, i) => {
        const Icon = ICONS[i % ICONS.length];
        return (
          <li key={p.title} className="flex gap-4">
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
            <div>
              <h3 className="font-sans text-base font-semibold">{p.title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{p.text}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
