"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/lib/store";
import { useRef } from "react";

export default function BannerCarousel({ banners }: { banners: Banner[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function scrollBy(direction: -1 | 1) {
    const node = scrollRef.current;
    if (!node) return;

    node.scrollBy({
      left: direction * Math.min(node.clientWidth, 420),
      behavior: "smooth",
    });
  }

  return (
    <section className="card overflow-hidden rounded-3xl p-4">
      <div className="mb-4 flex items-center justify-between px-2">
        <div>
          <h2 className="text-xl font-semibold text-slate-950">Featured banners</h2>
          <p className="text-sm text-slate-500">Live campaigns from the storefront</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            aria-label="Previous banner"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            aria-label="Next banner"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex snap-x gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:thin]"
      >
        {banners.map((banner) => (
          <Link
            key={banner.id}
            href={banner.link}
            className="relative flex h-56 min-w-[82vw] snap-start overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm md:min-w-[520px]"
          >
            <Image
              src={banner.image_url}
              alt={banner.title}
              fill
              unoptimized
              sizes="(min-width: 768px) 520px, 82vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/25 to-transparent" />
            <div className="relative z-10 flex max-w-sm flex-col justify-end p-6 text-white">
              <p className="text-xs uppercase tracking-[0.25em] text-emerald-300">
                {banner.product_slug || "campaign"}
              </p>
              <h3 className="mt-2 text-2xl font-semibold">{banner.title}</h3>
              <p className="mt-2 text-sm text-slate-100">{banner.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
