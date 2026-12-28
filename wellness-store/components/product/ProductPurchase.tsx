"use client";

import { useState } from "react";
import Swatch from "@/components/product/Swatch";
import Chip from "@/components/ui/Chip";

type Props = { sizes: string[]; colours: string[]; inStock: boolean };

/** Pack and colour choice. "Add to cart" goes live with the cart and checkout. */
export default function ProductPurchase({ sizes, colours, inStock }: Props) {
  // Pre-select when there's only one option, so the customer has nothing to do.
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [colour, setColour] = useState<string | null>(colours.length === 1 ? colours[0] : null);

  return (
    <div className="space-y-7">
      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-[15px] font-medium text-ink-deep">Pack or size</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <Chip key={s} selected={size === s} onClick={() => setSize(s)}>{s}</Chip>
            ))}
          </div>
        </fieldset>
      )}

      {colours.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-[15px] font-medium text-ink-deep">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {colours.map((c) => (
              <Chip key={c} selected={colour === c} onClick={() => setColour(c)}>
                <Swatch name={c} size={20} /> {c}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <button type="button" disabled className="min-h-[60px] w-full rounded-full bg-surface-strong px-6 text-lg font-semibold text-ink-deep disabled:cursor-not-allowed">
          {inStock ? "Ordering opens soon" : "Sold out"}
        </button>
        {inStock && <p className="mt-3 text-center text-sm text-ink/75">You&apos;ll be able to order and pay right here.</p>}
      </div>
    </div>
  );
}
