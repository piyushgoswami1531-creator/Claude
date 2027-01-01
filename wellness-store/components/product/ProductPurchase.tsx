"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCart } from "@/app/cart/actions";
import { CART_EVENT } from "@/components/cart/CartLink";
import Swatch from "@/components/product/Swatch";
import WhatsAppButton from "@/components/product/WhatsAppButton";
import { buttonClass } from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import { variantPrice } from "@/lib/catalog";
import { discountPercent, formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { orderOnWhatsApp } from "@/lib/whatsapp";

type Props = { product: Pick<Product, "name" | "slug" | "price" | "sale_price" | "in_stock" | "variants"> };

const unique = (values: string[]) => [...new Set(values.filter(Boolean))];

/** Price, pack and colour choice, and the button to order. */
export default function ProductPurchase({ product }: Props) {
  const { variants } = product;
  const sizes = unique(variants.map((v) => v.size));
  const colours = unique(variants.map((v) => v.colour));

  // Start on the first one that can be bought, so there's always a clear price.
  const [chosen, setChosen] = useState(() => variants.find((v) => v.stock > 0) ?? variants[0]);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const pick = (size: string, colour: string) => {
    const next = variants.find((v) => v.size === size && v.colour === colour);
    if (!next) return;
    setChosen(next);
    setAdded(false);
    setError("");
  };
  const available = (size: string, colour: string) => product.in_stock && variants.some((v) => v.size === size && v.colour === colour && v.stock > 0);

  const canBuy = product.in_stock && Boolean(chosen) && chosen.stock > 0;
  const price = chosen ? variantPrice(product, chosen) : product.sale_price ?? product.price;
  const onSale = product.sale_price !== null && (!chosen || chosen.price === null);

  const add = () =>
    start(async () => {
      setError("");
      const res = await addToCart(chosen.id);
      if (res.ok) {
        setAdded(true);
        window.dispatchEvent(new Event(CART_EVENT));
      } else setError(res.message);
    });

  return (
    <div className="space-y-7">
      <div aria-live="polite">
        <p className="flex flex-wrap items-baseline gap-3">
          <span className="text-2xl font-semibold text-ink-deep md:text-3xl">{formatPrice(price)}</span>
          {onSale && (
            <>
              <span className="text-lg text-ink/75 line-through">{formatPrice(product.price)}</span>
              <span className="rounded-full bg-primary px-2.5 py-1 text-sm font-semibold text-canvas">Save {discountPercent(product.price, product.sale_price!)}%</span>
            </>
          )}
        </p>
        <p className="mt-1 text-sm text-ink/75">
          Inclusive of all taxes. {canBuy ? (chosen.stock <= 3 ? `Only ${chosen.stock} left.` : "In stock.") : "Sold out."}
        </p>
      </div>

      {sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-[15px] font-medium text-ink-deep">Pack or size</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <Chip key={s} selected={chosen?.size === s} onClick={() => pick(s, chosen?.colour ?? "")} className={available(s, chosen?.colour ?? "") ? "" : "line-through"}>{s}</Chip>
            ))}
          </div>
        </fieldset>
      )}

      {colours.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-[15px] font-medium text-ink-deep">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {colours.map((c) => (
              <Chip key={c} selected={chosen?.colour === c} onClick={() => pick(chosen?.size ?? "", c)} className={available(chosen?.size ?? "", c) ? "" : "line-through"}>
                <Swatch name={c} size={20} /> {c}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      {orderOnWhatsApp ? (
        <WhatsAppButton
          enquiry={{ name: product.name, slug: product.slug, inStock: canBuy, sizes: unique([chosen?.size ?? ""]), colours: unique([chosen?.colour ?? ""]), price }}
        />
      ) : (
      <div>
        <button type="button" onClick={add} disabled={!canBuy || pending} className={buttonClass("primary", "min-h-[60px] w-full text-lg disabled:cursor-not-allowed disabled:opacity-60")}>
          {!canBuy ? "Sold out" : pending ? "Adding…" : added ? "Add another" : "Add to cart"}
        </button>
        <div aria-live="polite">
          {added && <Link href="/cart" className={buttonClass("outline", "mt-3 min-h-[56px] w-full text-lg")}>Added. Go to cart</Link>}
          {error && <p role="alert" className="mt-3 text-base font-medium text-ink-deep">{error}</p>}
        </div>
      </div>
      )}
    </div>
  );
}
