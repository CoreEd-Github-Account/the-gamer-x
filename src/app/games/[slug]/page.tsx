import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import Newsletter from "../../../components/Newsletter";
import { getGlobalSettings } from "../../../lib/wordpress";
import {
  getGameBySlug as getLocalGameBySlug,
  getAllGameSlugs as getAllLocalGameSlugs,
  renderMarkdownToHtml,
} from "../../../lib/games";

export const dynamic = "force-dynamic";

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const slugs = await getAllLocalGameSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = await getLocalGameBySlug(slug);

  if (!game) {
    return {
      title: "Game Not Found | TheGamerX",
    };
  }

  return {
    title: `${game.title} - Trending Game Hub | TheGamerX`,
    description:
      game.description ||
      `Explore ${game.title} on TheGamerX. Get gameplay overviews, news, updates, guides, and community insights.`,
  };
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const [game, globalSettings] = await Promise.all([
    getLocalGameBySlug(slug),
    getGlobalSettings(),
  ]);

  if (!game) {
    notFound();
  }

  const renderedContent = game.content ? await renderMarkdownToHtml(game.content) : "";

  return (
    <div className="min-h-screen flex flex-col bg-[#080b11] text-[#f8fafc] selection:bg-blue-600/30 selection:text-blue-200">
      <Header />

      <main className="flex-1 relative overflow-hidden">
        {/* Ambient background glows */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-gradient-to-b from-blue-600/10 via-blue-700/5 to-transparent blur-3xl pointer-events-none -z-0" />
        <div className="absolute top-40 right-10 w-96 h-96 bg-purple-600/5 rounded-full blur-3xl pointer-events-none -z-0" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16">
          {/* Breadcrumb & Back Link */}
          {/* Top Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5 text-xs font-semibold tracking-wider text-slate-400">
            <nav className="flex items-center gap-2 min-w-0" aria-label="Breadcrumb">
              <Link
                href="/"
                className="hover:text-blue-400 transition-colors duration-150"
              >
                HOME
              </Link>
              <span className="text-slate-600">/</span>
              <Link
                href="/games"
                className="hover:text-blue-400 transition-colors duration-150 whitespace-nowrap"
              >
                TRENDING GAMES
              </Link>
              <span className="text-slate-600">/</span>
              <span className="text-blue-400 uppercase font-bold truncate max-w-[180px] sm:max-w-[280px]">
                {game.title}
              </span>
            </nav>

            <Link
              href="/games"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0e131f] border border-white/10 hover:border-blue-500/40 text-xs text-slate-300 hover:text-white transition-all group flex-shrink-0"
            >
              <span className="transition-transform group-hover:-translate-x-0.5">
                &larr;
              </span>
              <span>Back to Games</span>
            </Link>
          </div>

          {/* Unified Game Hub Header Card */}
          <header className="mb-8 rounded-2xl bg-[#0e131f] border border-white/10 overflow-hidden shadow-2xl shadow-black/40">
            {/* Banner Artwork with Gradient Overlay */}
            {game.imageUrl ? (
              <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] bg-slate-900">
                <Image
                  src={game.imageUrl}
                  alt={game.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 896px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e131f] via-[#0e131f]/45 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2.5 mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black tracking-widest uppercase bg-blue-600/25 backdrop-blur-sm text-blue-300 border border-blue-500/40">
                      {game.category || "TRENDING GAME"}
                    </span>

                    {game.isFeatured && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-amber-500/20 backdrop-blur-sm text-amber-300 border border-amber-500/40">
                        <span>&#9733;</span> FEATURED TITLE
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/50 backdrop-blur-sm text-emerald-300 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Active Hub
                    </span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.1] drop-shadow-sm">
                    {game.title}
                  </h1>

                  {game.description && (
                    <p className="mt-2.5 text-xs sm:text-sm text-slate-200/90 max-w-2xl leading-relaxed line-clamp-2">
                      {game.description}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8 pb-4">
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black tracking-widest uppercase bg-blue-600/20 text-blue-300 border border-blue-500/40">
                    {game.category || "TRENDING GAME"}
                  </span>
                  {game.isFeatured && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-amber-500/15 text-amber-300 border border-amber-500/40">
                      <span>&#9733;</span> FEATURED TITLE
                    </span>
                  )}
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.1]">
                  {game.title}
                </h1>
              </div>
            )}

            {/* Organized Metadata & Actions Strip */}
            <div className="px-5 sm:px-8 py-4 border-t border-white/10 bg-[#0b0f19]/90 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-black text-xs shadow-md shadow-blue-500/25 flex-shrink-0">
                  GX
                </div>
                <div>
                  <div className="font-bold text-slate-100 leading-tight">
                    TheGamerX Intelligence
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Verified Game Hub &amp; Live Tracking
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 pr-2.5 border-r border-white/10">
                  <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500 mr-0.5 hidden sm:inline">
                    Share
                  </span>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                      `${game.title} on TheGamerX`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share on X / Twitter"
                    className="w-8 h-8 rounded-lg bg-[#080b11] border border-white/10 hover:border-blue-500/50 hover:text-blue-400 text-slate-400 flex items-center justify-center transition-all"
                  >
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href={`https://reddit.com/submit?title=${encodeURIComponent(
                      `${game.title} on TheGamerX`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Share on Reddit"
                    className="w-8 h-8 rounded-lg bg-[#080b11] border border-white/10 hover:border-orange-500/50 hover:text-orange-400 text-slate-400 flex items-center justify-center transition-all"
                  >
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-4.723 4.194a.344.344 0 0 0-.244.1c-.134.134-.134.35 0 .484.81.81 2.215 1.096 3.217 1.096 1.003 0 2.408-.286 3.218-1.096a.343.343 0 0 0 0-.484.343.343 0 0 0-.484 0c-.63.63-1.802.89-2.734.89-.932 0-2.104-.26-2.734-.89a.344.344 0 0 0-.239-.1z" />
                    </svg>
                  </a>
                </div>

                <Link
                  href={`/forum/${game.slug || game.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/25 transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                  </svg>
                  <span>Forum &rarr;</span>
                </Link>
              </div>
            </div>
          </header>

          {/* Rendered Article Content Card */}
          <article className="relative rounded-2xl bg-[#0e131f]/70 border border-white/5 p-6 sm:p-8">
            <div
              className="story-content prose prose-invert prose-blue max-w-none text-slate-300 leading-relaxed text-sm sm:text-base space-y-5"
              dangerouslySetInnerHTML={{ __html: renderedContent }}
            />
          </article>

          {/* Discuss on Forum Callout Banner */}
          <div className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-blue-950/30 via-[#0e131f] to-[#0e131f] border border-blue-500/30 shadow-lg shadow-blue-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-400">
                  Game Hub Discussion
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Discuss {game.title} with fellow gamers
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">
                Looking for build guides, boss strategies, or lore discussion? Head over to the community forum.
              </p>
            </div>
            <Link
              href={`/forum/${game.slug || game.id}`}
              className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs tracking-wide shadow-md shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
              </svg>
              <span>Discuss on Forum &rarr;</span>
            </Link>
          </div>
        </div>

        {/* Global Newsletter integration */}
        <Newsletter
          heading={globalSettings.newsletterHeading}
          subtitle={globalSettings.newsletterSubtitle}
          settings={globalSettings}
        />
      </main>

      <Footer
        aboutText={globalSettings.footerAboutText}
        copyrightText={globalSettings.copyrightText}
        twitterLink={globalSettings.twitterLink}
        discordLink={globalSettings.discordLink}
        youtubeLink={globalSettings.youtubeLink}
        settings={globalSettings}
      />
    </div>
  );
}
