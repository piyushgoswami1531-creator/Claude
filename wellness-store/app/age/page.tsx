import type { Metadata } from "next";
import Link from "next/link";
import { confirmAge } from "@/app/age/actions";
import { buttonClass } from "@/components/ui/Button";
import { safeNextPath } from "@/lib/age";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Confirm your age" };

type Props = { searchParams: Promise<{ next?: string | string[]; under?: string }> };

export default async function AgePage({ searchParams: searchParamsPromise }: Props) {
  const searchParams = await searchParamsPromise;
  const { minimumAge, name } = siteConfig;
  const next = safeNextPath(searchParams.next);

  return (
    <div className="container flex min-h-[100dvh] flex-col items-center justify-center py-12">
      <div className="w-full max-w-md">
        <p className="font-serif text-xl text-ink-deep">{name}</p>
        {searchParams.under ? (
          <>
            <h1 className="mt-6 text-4xl leading-tight">This shop is for adults only.</h1>
            <p className="mt-4 text-base leading-relaxed text-ink/80">You need to be {minimumAge} or older to come in. You can close this page now.</p>
            <Link href="/age" className="mt-8 inline-flex min-h-[48px] items-center text-base font-medium text-ink-deep underline underline-offset-4">
              I tapped the wrong button
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-4xl leading-tight">Are you {minimumAge} or older?</h1>
            <p className="mt-4 text-base leading-relaxed text-ink/80">This shop sells products for adults. Please confirm your age to continue.</p>
            {/* A plain form, so it also works without JavaScript */}
            <form action={confirmAge} className="mt-8 flex flex-col gap-3">
              <input type="hidden" name="next" value={next} />
              <button type="submit" className={buttonClass("primary", "min-h-[56px] w-full text-lg")}>Yes, I&apos;m {minimumAge} or older</button>
              <Link href="/age?under=1" className={buttonClass("outline", "min-h-[56px] w-full text-lg")}>No, I&apos;m under {minimumAge}</Link>
            </form>
            <p className="mt-6 text-sm leading-relaxed text-ink/75">
              We remember your answer on this device for 30 days, using one cookie. Read our{" "}
              <Link href="/about" className="underline underline-offset-4">privacy promise</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
