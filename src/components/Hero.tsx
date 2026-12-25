"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { HERO_SLIDES } from "../data/landingData";
import { HeroSlide } from "../types";

interface HeroProps {
  slides?: HeroSlide[];
}

const MAX_HERO_SLIDES = 10;

export const Hero: React.FC<HeroProps> = ({ slides = HERO_SLIDES }) => {
  const activeSlides = (slides && slides.length > 0 ? slides : HERO_SLIDES).slice(0, MAX_HERO_SLIDES);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const safeSlideIndex = activeSlideIndex < activeSlides.length ? activeSlideIndex : 0;
  const currentSlide = activeSlides[safeSlideIndex] || activeSlides[0];
  const isImgError = currentSlide.imageUrl ? failedImages[currentSlide.imageUrl] : true;

  return (
    <section className="relative w-full flex flex-col sm:flex-row sm:items-end overflow-hidden bg-[#080b11] sm:h-[calc(100vh-4.5rem)] sm:min-h-[560px] sm:max-h-[820px]">
      {/* Background Graphic & Image with Fallback */}
      <div className="relative sm:absolute inset-0 z-0 w-full aspect-[16/9] sm:aspect-auto sm:h-full overflow-hidden bg-[#080b11]">
        {!isImgError && currentSlide.imageUrl ? (
          <Image
            src={currentSlide.imageUrl}
            alt={currentSlide.imageAlt || currentSlide.title}
            fill
            priority
            onError={() => {
              if (currentSlide.imageUrl) {
                setFailedImages((prev) => ({
                  ...prev,
                  [currentSlide.imageUrl]: true,
                }));
              }
            }}
            className="object-cover sm:object-contain object-top sm:object-right scale-100 transition-transform duration-700 ease-out"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#121829] via-[#1c142b] to-[#080b11]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_35%,rgba(236,72,153,0.18),transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(37,99,235,0.18),transparent_40%)]" />
          </div>
        )}

        {/* Lighter Cinematic Gradients (keeps image bright & readable) */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#080b11]/90 via-[#080b11]/20 sm:via-[#080b11]/25 to-transparent" />
        <div className="absolute inset-0 hidden sm:block bg-gradient-to-r from-[#080b11]/75 via-[#080b11]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-14 sm:h-28 bg-gradient-to-t from-[#080b11] to-transparent" />
      </div>

      {/* Hero Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full -mt-6 sm:mt-0 pt-2 sm:pt-20 pb-10 sm:pb-16">
        <div className="max-w-2xl">
          {/* Label Badge */}
          <div className="inline-flex items-center gap-2 mb-2.5 sm:mb-3">
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-blue-400">
              {currentSlide.badge}
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-2xl sm:text-5xl lg:text-[56px] font-black text-white tracking-tight leading-[1.12] sm:leading-[1.08] drop-shadow-md mb-3.5 sm:mb-4">
            {currentSlide.title}
          </h1>

          {/* Subtext description */}
          <p className="text-slate-300 text-xs sm:text-base leading-relaxed max-w-xl mb-6 sm:mb-7 font-normal">
            {currentSlide.description}
          </p>

          {/* CTA Action & Slide Number Nav */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <Link
              href={
                currentSlide.ctaLink && !currentSlide.ctaLink.startsWith("#")
                  ? currentSlide.ctaLink
                  : `/stories/${currentSlide.slug || currentSlide.id}`
              }
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-md bg-transparent border border-white/20 text-white hover:bg-white hover:text-black hover:border-white font-bold text-xs uppercase tracking-widest transition-all duration-200 group shadow-lg shadow-black/40 w-fit"
            >
              <span>{currentSlide.ctaText}</span>
              <span className="transform transition-transform duration-200 group-hover:translate-x-1">
                &rarr;
              </span>
            </Link>

            {/* Slide Pagination Indicator */}
            <div
              className="flex items-center gap-3 pt-2 sm:pt-0"
              role="tablist"
              aria-label="Hero Slides"
            >
              {activeSlides.map((slide, idx) => {
                const isActive = idx === safeSlideIndex;
                return (
                  <button
                    key={slide.id || idx}
                    onClick={() => setActiveSlideIndex(idx)}
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${slide.number}: ${slide.title}`}
                    className="flex items-center gap-2 group cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`text-xs font-mono font-bold transition-colors ${
                        isActive
                          ? "text-blue-400"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {slide.number}
                    </span>
                    {isActive && (
                      <span className="w-8 sm:w-10 h-0.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.8)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
