import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import Newsletter from "../../../components/Newsletter";
import LiveCommentsSection from "../../../components/LiveCommentsSection";
import StoryReactionBar from "../../../components/StoryReactionBar";
import ProtectedForumButton from "../../../components/ProtectedForumButton";
import { Story } from "../../../types";
import {
  getStoryBySlug as getWpStoryBySlug,
  getAllStorySlugs as getAllWpStorySlugs,
  getGlobalSettings,
} from "../../../lib/wordpress";
import {
  getHeroSlideBySlug,
  getAllHeroSlugs,
  renderMarkdownToHtml,
} from "../../../lib/hero";
import {
  getStoryBySlug,
  getAllStorySlugs,
} from "../../../lib/stories";

export const dynamic = "force-dynamic";

interface StoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const [localSlugs, heroSlugs, wpSlugs] = await Promise.all([
      getAllStorySlugs(),
      getAllHeroSlugs(),
      getAllWpStorySlugs(),
    ]);
    const all = Array.from(new Set([...localSlugs, ...heroSlugs, ...wpSlugs]));
    return all.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;

  // Check hero slides first
  const heroSlide = await getHeroSlideBySlug(slug);
  if (heroSlide) {
    return {
      title: `${heroSlide.title} | TheGamerX`,
      description:
        heroSlide.description ||
        `Read the full story: ${heroSlide.title} on TheGamerX.`,
    };
  }

  // Check local stories next
  const localStory = await getStoryBySlug(slug);
  if (localStory) {
    return {
      title: `${localStory.title} | TheGamerX`,
      description:
        localStory.description ||
        `Read the latest story: ${localStory.title} on TheGamerX.`,
    };
  }

  const story = await getWpStoryBySlug(slug);

  if (!story) {
    return {
      title: "Story Not Found | TheGamerX",
    };
  }

  return {
    title: `${story.title} | TheGamerX`,
    description:
      story.description ||
      `Read the latest story: ${story.title} on TheGamerX - your source for breaking gaming news and insights.`,
  };
}

export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;

  // 1. Check if this is a Hero slide story
  const [heroSlide, localStory] = await Promise.all([
    getHeroSlideBySlug(slug),
    getStoryBySlug(slug),
  ]);
  let activeStory: Story | null = null;

  if (heroSlide) {
    const renderedContent = await renderMarkdownToHtml(heroSlide.content || "");
    activeStory = {
      id: heroSlide.id,
      title: heroSlide.title,
      category: heroSlide.badge || "Featured Story",
      date: localStory?.date || "October 2026",
      readTime: localStory?.readTime || "5 min read",
      imageUrl: heroSlide.imageUrl,
      slug: heroSlide.slug || heroSlide.id,
      description: heroSlide.description,
      content: renderedContent,
      likes: localStory?.likes ?? 0,
      dislikes: localStory?.dislikes ?? 0,
    };
  } else {
    // 2. Check local stories
    if (localStory) {
      const renderedContent = await renderMarkdownToHtml(localStory.content || "");
      activeStory = {
        ...localStory,
        content: renderedContent,
      };
    } else {
      // 3. Fallback to WP mock
      activeStory = await getWpStoryBySlug(slug);
    }
  }

  const globalSettings = await getGlobalSettings();

  if (!activeStory) {
    notFound();
  }

  const story = activeStory;

  return (
    <div className="min-h-screen flex flex-col bg-[#090c13] text-[#f8fafc] selection:bg-blue-600/30 selection:text-blue-200">
      <Header />

      <main className="flex-1">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
          {/* Article Header */}
          <header className="mb-8">
            {/* Back link + Category & Read Time on same line */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs">
              <Link
                href="/#news"
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-blue-400 transition-colors"
              >
                <span>&larr;</span>
                <span>All stories</span>
              </Link>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-blue-400 tracking-wide">
                  {story.category}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-slate-400">{story.readTime || "5 min read"}</span>
              </div>
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-[44px] font-extrabold text-white tracking-tight leading-[1.14] mb-4">
              {story.title}
            </h1>

            {/* Standfirst / Summary Deck */}
            {story.description && (
              <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed mb-6">
                {story.description}
              </p>
            )}
          </header>

          {/* Featured Image */}
          {story.imageUrl && (
            <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden mb-10 bg-slate-900 border border-white/5">
              <Image
                src={story.imageUrl}
                alt={story.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 768px"
                className="object-cover object-top"
              />
            </div>
          )}

          {/* Article Body Content */}
          <div
            className="story-content"
            dangerouslySetInnerHTML={{ __html: story.content || "" }}
          />

          {/* Byline & Share Bar */}
          <div className="mt-10 mb-6 flex items-center justify-between gap-4 py-3.5 border-y border-white/5 text-xs text-slate-400">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-[11px] font-bold text-blue-400">
                GX
              </div>
              <div>
                <span className="text-slate-200 font-medium">TheGamerX Staff</span>
                <span className="text-slate-500 ml-2">{story.date || "October 2026"}</span>
              </div>
            </div>

            {/* Like / Dislike & Share */}
            <StoryReactionBar
              slug={story.slug || story.id}
              title={story.title}
              initialLikes={story.likes ?? 0}
              initialDislikes={story.dislikes ?? 0}
            />
          </div>

          {/* Discuss on Forum Callout Banner */}
          <div className="mt-6 p-6 rounded-2xl bg-gradient-to-r from-blue-950/30 via-[#0e131f] to-[#0e131f] border border-blue-500/30 shadow-lg shadow-blue-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-400">
                  Community Discussion
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                What do you think of this story?
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md leading-relaxed">
                Join our gaming community on the forum to debate theories, share reactions, and discuss with other players.
              </p>
            </div>
            <ProtectedForumButton
              href={`/forum/${story.slug || story.id}`}
              className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs tracking-wide shadow-md shadow-blue-600/30 hover:shadow-blue-600/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
              </svg>
              <span>Discuss on Forum &rarr;</span>
            </ProtectedForumButton>
          </div>

          {/* Live Comments Section */}
          <LiveCommentsSection
            postSlug={story.slug || story.id}
            postTitle={story.title}
            category={story.category}
          />

          {/* Article Footer */}
          <footer className="mt-12 pt-6 border-t border-white/5 flex items-center justify-end">
            <Link
              href="/#news"
              className="text-xs text-slate-400 hover:text-blue-400 transition flex items-center gap-1"
            >
              <span>&larr;</span>
              <span>Back to all stories</span>
            </Link>
          </footer>
        </article>

        {/* Global Newsletter */}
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
