"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { FORUM_CATEGORIES, FORUM_THREADS } from "../../data/forumData";
import { ForumThread, Story, TrendingGame } from "../../types";
import { useGamerAuth } from "../../context/GamerAuthContext";
import { useSession } from "../../lib/authClient";

interface ForumPostCard {
  slug: string;
  title: string;
  label: string;
  imageUrl: string;
  description?: string;
}

export default function ForumPage() {
  const { currentGamer } = useGamerAuth();
  const { data: session } = useSession();
  const authUser = session?.user;
  const authUserName =
    authUser?.name?.trim() || authUser?.email?.split("@")[0] || "";
  const [threads, setThreads] = useState<ForumThread[]>(FORUM_THREADS);
  const [postCards, setPostCards] = useState<ForumPostCard[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeSort, setActiveSort] = useState<"hot" | "latest" | "top">("hot");
  const [upvotedThreadIds, setUpvotedThreadIds] = useState<Set<string>>(new Set());

  // Load latest threads + post cards from API on mount
  useEffect(() => {
    fetch("/api/forum/threads")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.threads) && data.threads.length > 0) {
          setThreads(data.threads);
        }
      })
      .catch(() => {});

    Promise.all([
      fetch("/api/stories").then((r) => r.json()).catch(() => null),
      fetch("/api/games").then((r) => r.json()).catch(() => null),
    ]).then(([storiesRes, gamesRes]) => {
      const seen = new Set<string>();
      const cards: ForumPostCard[] = [];

      const stories: Story[] = Array.isArray(storiesRes?.stories) ? storiesRes.stories : [];
      for (const s of stories) {
        if (s.isActive === false) continue;
        const slug = (s.slug || s.id || "").trim();
        if (!slug || seen.has(slug) || !s.imageUrl) continue;
        seen.add(slug);
        cards.push({
          slug,
          title: s.title,
          label: s.category || "Story",
          imageUrl: s.imageUrl,
          description: s.description,
        });
      }

      const games: TrendingGame[] = Array.isArray(gamesRes?.games) ? gamesRes.games : [];
      for (const g of games) {
        if (g.isActive === false) continue;
        const slug = (g.slug || g.id || "").trim();
        if (!slug || seen.has(slug) || !g.imageUrl) continue;
        seen.add(slug);
        cards.push({
          slug,
          title: g.title,
          label: g.category || "Game Hub",
          imageUrl: g.imageUrl,
          description: g.description,
        });
      }

      setPostCards(cards.slice(0, 6));
    });
  }, []);

  // New Topic Modal State
  const [isNewTopicModalOpen, setIsNewTopicModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<ForumThread["category"]>("Game Hubs");
  const [newGameTag, setNewGameTag] = useState("");
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newContent, setNewContent] = useState("");
  const [publishSuccess, setPublishSuccess] = useState(false);

  // Filter & Search Logic
  const filteredThreads = useMemo(() => {
    let list = threads;

    if (selectedCategory !== "all") {
      list = list.filter((t) => {
        const catObj = FORUM_CATEGORIES.find((c) => c.slug === selectedCategory);
        return catObj ? t.category === catObj.name : true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.content.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.gameTag && t.gameTag.toLowerCase().includes(q)) ||
          t.author.name.toLowerCase().includes(q)
      );
    }

    // Sorting
    return [...list].sort((a, b) => {
      // Pinned always on top
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      if (activeSort === "hot") {
        return b.upvotes * 2 + b.repliesCount * 3 - (a.upvotes * 2 + a.repliesCount * 3);
      }
      if (activeSort === "top") {
        return b.upvotes - a.upvotes;
      }
      // "latest"
      return b.id.localeCompare(a.id);
    });
  }, [threads, selectedCategory, searchQuery, activeSort]);

  // Handle Upvote
  const handleToggleUpvote = async (threadId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const isUpvoted = upvotedThreadIds.has(threadId);
    const targetThread = threads.find((t) => t.id === threadId);
    if (!targetThread) return;

    setUpvotedThreadIds((prev) => {
      const next = new Set(prev);
      if (isUpvoted) next.delete(threadId);
      else next.add(threadId);
      return next;
    });

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id === threadId) {
          return {
            ...t,
            upvotes: isUpvoted ? Math.max(0, t.upvotes - 1) : t.upvotes + 1,
          };
        }
        return t;
      })
    );

    try {
      await fetch(`/api/forum/threads/${targetThread.slug}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upvote",
          increment: !isUpvoted,
        }),
      });
    } catch {
      // Retain optimistic UI state
    }
  };

  // Handle Create Topic
  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const slug = newTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const authorDisplayName = authUserName
      ? authUserName
      : currentGamer
      ? currentGamer.displayName || currentGamer.username
      : newAuthorName.trim() || "GamerPlayer";

    const idSuffix =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().slice(0, 8)
        : String(threads.length + 1);

    const newThread: ForumThread = {
      id: `thread-${idSuffix}`,
      slug: slug || `discussion-${idSuffix}`,
      title: newTitle.trim(),
      category: newCategory,
      gameTag: newGameTag.trim() || undefined,
      isPinned: false,
      upvotes: 1,
      views: 1,
      repliesCount: 0,
      createdAt: "Just now",
      lastActivity: "Just now",
      author: currentGamer
        ? {
            name: authorDisplayName,
            badge: currentGamer.badge,
            badgeColor: currentGamer.badgeColor,
            steamId: currentGamer.steamId,
            psnId: currentGamer.psnId,
            postCount: 1,
          }
        : {
            name: authorDisplayName,
            badge: "Community Member",
            badgeColor: "#2563eb",
            postCount: 1,
          },
      content: newContent.trim(),
      reactions: { hype: 1, playedIt: 0, rip: 0, insightful: 0 },
      replies: [],
    };

    setThreads((prev) => [newThread, ...prev]);
    setUpvotedThreadIds((prev) => new Set(prev).add(newThread.id));
    setPublishSuccess(true);

    try {
      await fetch("/api/forum/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          gameTag: newGameTag.trim(),
          content: newContent.trim(),
          authorName: authorDisplayName,
        }),
      });
    } catch {
      // Retain optimistic UI state
    }

    setTimeout(() => {
      setPublishSuccess(false);
      setIsNewTopicModalOpen(false);
      setNewTitle("");
      setNewContent("");
      setNewGameTag("");
      setNewAuthorName("");
    }, 900);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080b11] text-[#f8fafc]">
      <Header />

      <main className="flex-1 pb-20">
        {/* Clean Forum Hero Banner */}
        <section className="border-b border-white/[0.06] bg-gradient-to-b from-[#0d1424] via-[#0a0f1b] to-[#080b11] pt-10 pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-blue-400 mb-2">
                  TheGamerX Community
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  Community Forums
                </h1>
                <p className="mt-2 text-sm text-slate-400 max-w-xl leading-relaxed">
                  Debate breaking gaming news, share builds and guides, compare hardware benchmarks, and talk with fellow players.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span>
                    <strong className="text-white font-semibold tabular-nums">{threads.length}</strong> discussions
                  </span>
                  <span className="text-slate-600">&bull;</span>
                  <span>
                    <strong className="text-white font-semibold tabular-nums">
                      {threads.reduce((sum, t) => sum + (t.repliesCount || 0), 0)}
                    </strong>{" "}
                    replies
                  </span>
                  <span className="text-slate-600">&bull;</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <strong className="text-emerald-400 font-semibold">342</strong> online
                  </span>
                </div>
              </div>

              <button
                onClick={() => setIsNewTopicModalOpen(true)}
                className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs tracking-wide shadow-md shadow-blue-600/25 transition-all cursor-pointer w-fit"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                <span>Start Discussion</span>
              </button>
            </div>

            {/* Search & Categories Row */}
            <div className="mt-7 flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <svg
                  className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search discussions, games, or members..."
                  className="w-full pl-10 pr-9 py-2.5 bg-[#080b11] border border-white/[0.08] rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs p-1 cursor-pointer"
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`flex-shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === "all"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-white/[0.03] text-slate-400 hover:text-white hover:bg-white/[0.07]"
                  }`}
                >
                  All Topics
                </button>

                {FORUM_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`flex-shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      selectedCategory === cat.slug
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-white/[0.03] text-slate-400 hover:text-white hover:bg-white/[0.07]"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Post & Game Discussion Cards Showcase */}
        {postCards.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Featured Discussion Hubs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pick a story or game to jump straight into its community forum.
                </p>
              </div>
              <span className="text-xs text-slate-500">
                <strong className="text-slate-300 font-semibold">{postCards.length}</strong> hubs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {postCards.map((card) => {
                const matched = threads.find(
                  (t) => t.slug.toLowerCase() === card.slug.toLowerCase()
                );
                const replyCount = matched?.repliesCount || 0;
                const topicCount = matched?.topics?.length || 0;

                return (
                  <Link
                    key={card.slug}
                    href={`/forum/${card.slug}`}
                    className="group rounded-2xl bg-[#0c111b] border border-white/[0.07] hover:border-blue-500/40 overflow-hidden transition-all flex flex-col shadow-lg shadow-black/20"
                  >
                    <div className="relative w-full aspect-[16/9] bg-[#080b11] overflow-hidden">
                      <Image
                        src={card.imageUrl}
                        alt={card.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0c111b] via-[#0c111b]/20 to-transparent" />
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#080b11]/80 backdrop-blur-sm text-blue-300 border border-blue-500/30">
                        {card.label}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug">
                          {card.title}
                        </h3>
                        {card.description && (
                          <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {card.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2 text-slate-400 tabular-nums">
                          <span>
                            <strong className="text-slate-200">{topicCount}</strong> topics
                          </span>
                          <span className="text-slate-600">&bull;</span>
                          <span>
                            <strong className="text-slate-200">{replyCount}</strong> replies
                          </span>
                        </div>
                        <span className="font-bold text-blue-400 group-hover:translate-x-0.5 transition-transform">
                          Join Forum &rarr;
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Main Forum Body: Ongoing Discussions */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Ongoing Discussions
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 8 Columns: Thread Feed */}
            <div className="lg:col-span-8 space-y-4">
              {/* Sort Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <div className="inline-flex rounded-lg bg-[#0c111b] p-0.5 border border-white/[0.07]">
                  {(
                    [
                      { id: "hot", label: "Hot" },
                      { id: "latest", label: "Latest" },
                      { id: "top", label: "Top" },
                    ] as const
                  ).map((sort) => (
                    <button
                      key={sort.id}
                      onClick={() => setActiveSort(sort.id)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        activeSort === sort.id
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {sort.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs text-slate-500">
                  <strong className="text-slate-300 font-semibold">{filteredThreads.length}</strong> threads
                </span>
              </div>

              {/* Thread Cards */}
              {filteredThreads.length === 0 ? (
                <div className="rounded-2xl bg-[#0c111b] border border-dashed border-white/10 p-12 text-center">
                  <h3 className="text-base font-bold text-white">No discussions found</h3>
                  <p className="mt-1.5 text-xs text-slate-400 max-w-sm mx-auto">
                    Try adjusting your search or category filter, or start a new thread.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory("all");
                      setSearchQuery("");
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredThreads.map((thread) => {
                    const isUpvoted = upvotedThreadIds.has(thread.id);

                    return (
                      <article
                        key={thread.id}
                        className={`group rounded-2xl bg-[#0c111b] hover:bg-[#101726] border transition-all p-4 sm:p-5 ${
                          thread.isPinned
                            ? "border-white/[0.08] border-l-2 border-l-blue-500"
                            : "border-white/[0.06] hover:border-white/[0.14]"
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          {/* Upvote Button */}
                          <button
                            onClick={(e) => handleToggleUpvote(thread.id, e)}
                            className={`flex flex-col items-center justify-center w-11 py-2 rounded-xl border transition-all cursor-pointer flex-shrink-0 ${
                              isUpvoted
                                ? "bg-blue-600/20 border-blue-500/60 text-blue-300"
                                : "bg-[#080b11] border-white/[0.07] text-slate-400 hover:text-white hover:border-white/20"
                            }`}
                            aria-label="Upvote this thread"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                            </svg>
                            <span className="text-xs font-bold tabular-nums mt-0.5">
                              {thread.upvotes}
                            </span>
                          </button>

                          {/* Body */}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              {thread.isPinned && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-300">
                                  Pinned
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/[0.06] text-slate-300">
                                {thread.category}
                              </span>
                              {thread.gameTag && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-600/15 text-blue-300">
                                  #{thread.gameTag}
                                </span>
                              )}
                            </div>

                            <h2 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors leading-snug">
                              <Link href={`/forum/${thread.slug}`} className="focus:outline-none">
                                {thread.title}
                              </Link>
                            </h2>

                            <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                              {thread.content.replace(/[#*`_>]/g, "").slice(0, 160)}
                            </p>

                            <div className="mt-3 pt-2.5 border-t border-white/[0.05] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                              <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-bold text-[9px] text-blue-300">
                                  {thread.author.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-semibold text-slate-300">
                                  {thread.author.name}
                                </span>
                                <span>&bull;</span>
                                <span>{thread.createdAt}</span>
                              </div>

                              <div className="flex items-center gap-4 tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                  </svg>
                                  <strong className="text-slate-300 font-semibold">{thread.repliesCount}</strong>
                                </span>

                                <span className="inline-flex items-center gap-1">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  <span>{thread.views.toLocaleString()}</span>
                                </span>

                                <span className="hidden sm:inline">
                                  {thread.lastActivity}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sticky Right Sidebar */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              {/* Trending Game Hubs */}
              <div className="rounded-2xl bg-[#0c111b] border border-white/[0.07] p-5">
                <div className="flex items-center justify-between mb-3.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    Trending Hubs
                  </h3>
                  <Link href="/#trending" className="text-[11px] font-semibold text-blue-400 hover:text-blue-300">
                    View all &rarr;
                  </Link>
                </div>

                <div className="space-y-2">
                  {[
                    { name: "GTA VI", count: "142 discussions", color: "from-pink-600 to-rose-700" },
                    { name: "Elden Ring", count: "98 discussions", color: "from-amber-600 to-yellow-700" },
                    { name: "Black Myth Wukong", count: "74 discussions", color: "from-red-600 to-amber-700" },
                    { name: "Cyberpunk 2077", count: "61 discussions", color: "from-cyan-600 to-blue-700" },
                    { name: "Call of Duty", count: "55 discussions", color: "from-emerald-600 to-teal-700" },
                  ].map((hub) => (
                    <button
                      key={hub.name}
                      onClick={() => setSearchQuery(hub.name)}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#080b11] hover:bg-white/[0.04] border border-white/[0.05] transition-all text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${hub.color} flex items-center justify-center text-xs font-black text-white`}>
                          {hub.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">
                            {hub.name}
                          </p>
                          <p className="text-[10px] text-slate-500">{hub.count}</p>
                        </div>
                      </div>
                      <span className="text-slate-600 group-hover:text-blue-400 text-xs transition-colors">
                        &rarr;
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Top Contributors */}
              <div className="rounded-2xl bg-[#0c111b] border border-white/[0.07] p-5">
                <h3 className="text-xs font-black uppercase tracking-wider text-white mb-3.5">
                  Top Contributors
                </h3>

                <div className="space-y-3">
                  {[
                    { name: "CircuitBreaker", badge: "Hardware Guru", karma: 3420, rank: 1 },
                    { name: "ViceCityWatcher", badge: "Dev Insider", karma: 2890, rank: 2 },
                    { name: "TarnishedLore", badge: "Pro Reviewer", karma: 2150, rank: 3 },
                    { name: "ValkyrieRunner", badge: "Day 1 Gamer", karma: 1820, rank: 4 },
                  ].map((user) => (
                    <div key={user.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                            user.rank === 1
                              ? "bg-amber-500/20 text-amber-300"
                              : user.rank === 2
                              ? "bg-slate-400/20 text-slate-300"
                              : "bg-white/[0.06] text-slate-400"
                          }`}
                        >
                          {user.rank}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-200">{user.name}</p>
                          <p className="text-[10px] text-slate-500">{user.badge}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums">
                        {user.karma.toLocaleString()} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Guidelines */}
              <div className="rounded-2xl bg-[#0c111b] border border-white/[0.06] p-5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                  Community Guidelines
                </h3>
                <ul className="space-y-1.5 text-[11px] text-slate-500 leading-relaxed">
                  <li>&bull; Wrap campaign spoilers in spoiler tags.</li>
                  <li>&bull; Keep discussions respectful — no flame wars.</li>
                  <li>&bull; Cite leak sources when posting rumors or specs.</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Start Discussion Modal */}
      {isNewTopicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#0b0f1a] border border-blue-500/40 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-lg">💬</span>
                <h3 className="text-base font-bold text-white">Start a New Discussion</h3>
              </div>
              <button
                onClick={() => setIsNewTopicModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {publishSuccess ? (
              <div className="py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 text-2xl flex items-center justify-center mx-auto mb-3">
                  ✓
                </div>
                <h4 className="text-lg font-bold text-white">Discussion Published!</h4>
                <p className="text-xs text-slate-400 mt-1">Your topic has been posted to the community feed.</p>
              </div>
            ) : (
              <form onSubmit={handleCreateTopic} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Discussion Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. GTA VI PC release timing: What to realistically expect"
                    className="w-full px-3.5 py-2.5 bg-[#080b11] border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Category *
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ForumThread["category"])}
                      className="w-full px-3 py-2.5 bg-[#080b11] border border-white/10 rounded-lg text-xs font-semibold text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="Game Hubs">🎮 Game Hubs</option>
                      <option value="Hardware & Tech">⚡ Hardware & Tech</option>
                      <option value="News & Leaks">🔥 News & Leaks</option>
                      <option value="Industry Debates">📊 Industry Debates</option>
                      <option value="Community Lounge">☕ Community Lounge</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Game Tag (Optional)
                    </label>
                    <input
                      type="text"
                      value={newGameTag}
                      onChange={(e) => setNewGameTag(e.target.value)}
                      placeholder="e.g. GTA VI, Elden Ring, RTX 5090"
                      className="w-full px-3.5 py-2.5 bg-[#080b11] border border-white/10 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* User Context Banner in Modal */}
                <div className="p-3 rounded-xl bg-[#080b11] border border-white/[0.06] flex items-center justify-between">
                  {authUser ? (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
                        {authUserName.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs text-slate-300">
                        Posting as <strong className="text-white">{authUserName}</strong>
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs text-slate-400">
                        Posting as Guest.
                      </span>
                      <Link
                        href="/login?callbackUrl=/forum"
                        className="text-xs font-semibold text-blue-400 hover:text-blue-300 underline underline-offset-2"
                      >
                        Sign in &rarr;
                      </Link>
                    </div>
                  )}
                </div>

                {!authUser && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Your Gamer Handle / Username
                    </label>
                    <input
                      type="text"
                      value={newAuthorName}
                      onChange={(e) => setNewAuthorName(e.target.value)}
                      placeholder="e.g. GhostOperator"
                      className="w-full px-3.5 py-2.5 bg-[#080b11] border border-white/10 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Content / Opening Post (Markdown supported) *
                  </label>
                  <textarea
                    required
                    rows={6}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Write your thoughts, benchmarks, questions, or analysis..."
                    className="w-full p-3 bg-[#080b11] border border-white/10 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsNewTopicModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-md shadow-blue-600/30 cursor-pointer"
                  >
                    Publish Discussion
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

