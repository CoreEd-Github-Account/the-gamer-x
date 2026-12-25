"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import { ForumThread, ForumReply, ForumTopic } from "../../../types";
import { useGamerAuth } from "../../../context/GamerAuthContext";
import { useSession } from "../../../lib/authClient";
import type { SourcePostMeta } from "../../../lib/forum";

interface ThreadDetailClientProps {
  initialThread: ForumThread;
  initialTopics?: ForumTopic[];
  sourcePost?: SourcePostMeta | null;
}

type VoteChoice = "like" | "dislike" | null;
type TopicTag = "Discussion" | "Question" | "Guide" | "Build" | "Bug / Help" | "Theory" | "Review";

const TOPIC_TAGS: TopicTag[] = [
  "Discussion",
  "Question",
  "Guide",
  "Build",
  "Bug / Help",
  "Theory",
  "Review",
];

function ThumbsUpIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
      />
    </svg>
  );
}

function ThumbsDownIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5"
      />
    </svg>
  );
}

export default function ThreadDetailClient({
  initialThread,
  initialTopics,
  sourcePost,
}: ThreadDetailClientProps) {
  const { currentGamer, openAuthModal } = useGamerAuth();
  const { data: session } = useSession();
  const authUser = session?.user;
  const authUserName =
    authUser?.name?.trim() || authUser?.email?.split("@")[0] || "Member";
  const [replyAuthNotice, setReplyAuthNotice] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [thread, setThread] = useState<ForumThread>(initialThread);
  const [replies, setReplies] = useState<ForumReply[]>(initialThread.replies || []);
  const [topics, setTopics] = useState<ForumTopic[]>(
    initialTopics ?? initialThread.topics ?? []
  );

  // Track user's local like/dislike choice per item key
  const voteStorageKey = `tgx_votes_${initialThread.slug}`;
  const [userVotes, setUserVotes] = useState<Record<string, VoteChoice>>({});

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(voteStorageKey);
        if (saved) setUserVotes(JSON.parse(saved));
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [voteStorageKey]);

  const persistVoteMap = (next: Record<string, VoteChoice>) => {
    setUserVotes(next);
    try {
      window.localStorage.setItem(voteStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  // Reactions state
  const [reactions, setReactions] = useState(
    initialThread.reactions || { hype: 0, playedIt: 0, rip: 0, insightful: 0 }
  );
  const [userReactions, setUserReactions] = useState<Record<string, boolean>>({});

  // Topics UI state
  const [topicSort, setTopicSort] = useState<"latest" | "liked" | "discussed">("latest");
  const [topicSearch, setTopicSearch] = useState("");
  const [expandedTopicIds, setExpandedTopicIds] = useState<Record<string, boolean>>(() => {
    const first = (initialTopics ?? initialThread.topics ?? [])[0];
    return first ? { [first.id]: true } : {};
  });

  // Create Topic modal state
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicTag, setNewTopicTag] = useState<TopicTag>("Discussion");
  const [newTopicAuthor, setNewTopicAuthor] = useState("");
  const [newTopicContent, setNewTopicContent] = useState("");
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);
  const [topicError, setTopicError] = useState("");

  // Per-topic comment composer state
  const [topicCommentDrafts, setTopicCommentDrafts] = useState<Record<string, string>>({});
  const [topicCommentAuthors, setTopicCommentAuthors] = useState<Record<string, string>>({});
  const [postingTopicComment, setPostingTopicComment] = useState<Record<string, boolean>>({});

  // General reply state
  const [replyContent, setReplyContent] = useState("");
  const [replyTab, setReplyTab] = useState<"write" | "preview">("write");
  const [replySuccess, setReplySuccess] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const totalTopicComments = useMemo(
    () => topics.reduce((sum, tp) => sum + (tp.comments?.length || 0), 0),
    [topics]
  );

  const filteredTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    const list = q
      ? topics.filter(
          (tp) =>
            tp.title.toLowerCase().includes(q) ||
            tp.content.toLowerCase().includes(q) ||
            (tp.tag || "").toLowerCase().includes(q) ||
            tp.author.name.toLowerCase().includes(q)
        )
      : [...topics];

    if (topicSort === "liked") {
      list.sort((a, b) => (b.likes - b.dislikes) - (a.likes - a.dislikes));
    } else if (topicSort === "discussed") {
      list.sort((a, b) => (b.comments?.length || 0) - (a.comments?.length || 0));
    }
    return list;
  }, [topics, topicSearch, topicSort]);

  const renderFormattedContent = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-base sm:text-lg font-black text-white mt-4 mb-2 tracking-tight">
            {line.replace("### ", "")}
          </h3>
        );
      }
      if (line.startsWith("#### ")) {
        return (
          <h4 key={idx} className="text-xs sm:text-sm font-bold text-blue-400 mt-3 mb-1 uppercase tracking-wider">
            {line.replace("#### ", "")}
          </h4>
        );
      }
      if (line.startsWith("> ")) {
        return (
          <blockquote
            key={idx}
            className="my-2.5 pl-3.5 border-l-2 border-blue-500 bg-blue-500/5 py-1.5 px-3 text-xs text-slate-300 italic rounded-r-lg"
          >
            {line.replace("> ", "")}
          </blockquote>
        );
      }
      if (line.startsWith("- ")) {
        return (
          <li key={idx} className="text-xs sm:text-sm text-slate-300 ml-4 list-disc mb-1 leading-relaxed">
            {line.replace("- ", "")}
          </li>
        );
      }
      if (line.includes(">!") && line.includes("!<")) {
        const parts = line.split(/(>!.*?!<)/g);
        return (
          <p key={idx} className="text-xs sm:text-sm text-slate-300 mb-2 leading-relaxed">
            {parts.map((p, pIdx) => {
              if (p.startsWith(">!") && p.endsWith("!<")) {
                const secret = p.slice(2, -2);
                return (
                  <span
                    key={pIdx}
                    className="inline-block bg-slate-800 text-slate-800 hover:text-white px-2 py-0.5 rounded cursor-pointer transition-colors border border-white/10 select-none group/spoiler"
                    title="Hover to reveal spoiler"
                  >
                    <span className="group-hover/spoiler:opacity-100 opacity-0 transition-opacity">
                      {secret}
                    </span>
                  </span>
                );
              }
              return p;
            })}
          </p>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }
      const boldFormatted = line.split(/(\*\*.*?\*\*)/g).map((chunk, cIdx) => {
        if (chunk.startsWith("**") && chunk.endsWith("**")) {
          return (
            <strong key={cIdx} className="text-white font-bold">
              {chunk.slice(2, -2)}
            </strong>
          );
        }
        return chunk;
      });

      return (
        <p key={idx} className="text-xs sm:text-sm text-slate-300 mb-1.5 leading-relaxed">
          {boldFormatted}
        </p>
      );
    });
  };

  // Unified persistent like/dislike handler
  const handleVote = async (params: {
    key: string;
    targetType: "thread" | "topic" | "topic-comment" | "reply";
    choice: "like" | "dislike";
    topicId?: string;
    commentId?: string;
  }) => {
    const { key, targetType, choice, topicId, commentId } = params;
    const prev = userVotes[key] || null;
    const next: VoteChoice = prev === choice ? null : choice;

    let deltaLikes = 0;
    let deltaDislikes = 0;
    if (prev === "like") deltaLikes -= 1;
    if (prev === "dislike") deltaDislikes -= 1;
    if (next === "like") deltaLikes += 1;
    if (next === "dislike") deltaDislikes += 1;

    persistVoteMap({ ...userVotes, [key]: next });

    const clampAdd = (val: number | undefined, delta: number) =>
      Math.max(0, Number(val || 0) + delta);

    if (targetType === "thread") {
      setThread((t) => ({
        ...t,
        likes: clampAdd(t.likes, deltaLikes),
        dislikes: clampAdd(t.dislikes, deltaDislikes),
      }));
    } else if (targetType === "reply" && commentId) {
      setReplies((list) =>
        list.map((r) =>
          r.id === commentId
            ? {
                ...r,
                likes: clampAdd(r.likes, deltaLikes),
                dislikes: clampAdd(r.dislikes, deltaDislikes),
              }
            : r
        )
      );
    } else if (targetType === "topic" && topicId) {
      setTopics((list) =>
        list.map((tp) =>
          tp.id === topicId
            ? {
                ...tp,
                likes: clampAdd(tp.likes, deltaLikes),
                dislikes: clampAdd(tp.dislikes, deltaDislikes),
              }
            : tp
        )
      );
    } else if (targetType === "topic-comment" && topicId && commentId) {
      setTopics((list) =>
        list.map((tp) =>
          tp.id === topicId
            ? {
                ...tp,
                comments: (tp.comments || []).map((c) =>
                  c.id === commentId
                    ? {
                        ...c,
                        likes: clampAdd(c.likes, deltaLikes),
                        dislikes: clampAdd(c.dislikes, deltaDislikes),
                      }
                    : c
                ),
              }
            : tp
        )
      );
    }

    try {
      await fetch(`/api/forum/threads/${thread.slug}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          topicId,
          commentId,
          deltaLikes,
          deltaDislikes,
        }),
      });
    } catch {
      // Keep optimistic update
    }
  };

  const handleToggleReaction = async (
    type: "hype" | "playedIt" | "rip" | "insightful"
  ) => {
    const nextActive = !userReactions[type];
    setUserReactions((prev) => ({ ...prev, [type]: nextActive }));
    setReactions((prev) => ({
      ...prev,
      [type]: nextActive ? prev[type] + 1 : Math.max(0, prev[type] - 1),
    }));

    try {
      await fetch(`/api/forum/threads/${thread.slug}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reaction",
          reactionType: type,
          increment: nextActive,
        }),
      });
    } catch {
      // Keep optimistic state
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim() || !newTopicContent.trim() || isCreatingTopic) {
      setTopicError("Please enter both a topic title and description.");
      return;
    }

    setTopicError("");
    setIsCreatingTopic(true);

    const authorDisplay = currentGamer
      ? currentGamer.displayName || currentGamer.username
      : newTopicAuthor.trim() || "GamerPlayer";

    try {
      const res = await fetch(`/api/forum/threads/${thread.slug}/topics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTopicTitle.trim(),
          tag: newTopicTag,
          content: newTopicContent.trim(),
          authorName: authorDisplay,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.topic) {
        setTopicError(data.message || "Could not create topic.");
        return;
      }

      setTopics((prev) => [data.topic as ForumTopic, ...prev]);
      setExpandedTopicIds((prev) => ({ ...prev, [data.topic.id]: true }));
      setNewTopicTitle("");
      setNewTopicContent("");
      setNewTopicAuthor("");
      setNewTopicTag("Discussion");
      setIsTopicModalOpen(false);
    } catch {
      setTopicError("Network error creating topic. Please try again.");
    } finally {
      setIsCreatingTopic(false);
    }
  };

  const handlePostTopicComment = async (e: React.FormEvent, topicId: string) => {
    e.preventDefault();
    const content = (topicCommentDrafts[topicId] || "").trim();
    if (!content || postingTopicComment[topicId]) return;

    setPostingTopicComment((prev) => ({ ...prev, [topicId]: true }));

    const authorDisplay = currentGamer
      ? currentGamer.displayName || currentGamer.username
      : (topicCommentAuthors[topicId] || "").trim() || "GamerPlayer";

    const optimistic: ForumReply = {
      id: `tc-${Date.now()}`,
      content,
      createdAt: "Just now",
      upvotes: 0,
      likes: 0,
      dislikes: 0,
      author: currentGamer
        ? {
            name: authorDisplay,
            badge: currentGamer.badge,
            badgeColor: currentGamer.badgeColor,
            steamId: currentGamer.steamId,
            psnId: currentGamer.psnId,
            postCount: 1,
          }
        : {
            name: authorDisplay,
            badge: "Community Member",
            badgeColor: "#2563eb",
            postCount: 1,
          },
    };

    setTopics((prev) =>
      prev.map((tp) =>
        tp.id === topicId
          ? { ...tp, comments: [...(tp.comments || []), optimistic] }
          : tp
      )
    );
    setTopicCommentDrafts((prev) => ({ ...prev, [topicId]: "" }));

    try {
      const res = await fetch(
        `/api/forum/threads/${thread.slug}/topics/${topicId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, authorName: authorDisplay }),
        }
      );
      const data = await res.json();
      if (data.success && data.comment) {
        setTopics((prev) =>
          prev.map((tp) =>
            tp.id === topicId
              ? {
                  ...tp,
                  comments: (tp.comments || []).map((c) =>
                    c.id === optimistic.id ? data.comment : c
                  ),
                }
              : tp
          )
        );
      }
    } catch {
      // Keep optimistic comment
    } finally {
      setPostingTopicComment((prev) => ({ ...prev, [topicId]: false }));
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim() || isSubmittingReply) return;

    if (!authUser) {
      setReplyAuthNotice(true);
      setReplyError(null);
      return;
    }

    setReplyAuthNotice(false);
    setReplyError(null);
    setIsSubmittingReply(true);
    const savedContent = replyContent.trim();

    try {
      const res = await fetch(`/api/forum/threads/${thread.slug}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: savedContent }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 401) {
        setReplyAuthNotice(true);
        return;
      }
      if (!res.ok || !data?.success) {
        setReplyError(data?.message || "Failed to post comment.");
        return;
      }
      if (data.reply) {
        setReplies((prev) => [...prev, data.reply]);
      } else {
        setReplies((prev) => [
          ...prev,
          {
            id: `rep-${Date.now()}`,
            author: {
              name: authUserName,
              badge: "Member",
              badgeColor: "#2563eb",
              postCount: 1,
            },
            createdAt: "Just now",
            content: savedContent,
            upvotes: 1,
            likes: 0,
            dislikes: 0,
          },
        ]);
      }
      setReplyContent("");
      setReplySuccess(true);
      setTimeout(() => setReplySuccess(false), 3000);
    } catch {
      setReplyError("Network error. Please try again.");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const threadVote = userVotes[`thread:${thread.slug}`] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#080b11] text-[#f8fafc]">
      <Header />

      <main className="flex-1 pb-20">
        {/* Forum Channel Header (Instantly reads as a Forum, not a Blog Post) */}
        <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#0b101b]">
          {sourcePost?.imageUrl && (
            <>
              <Image
                src={sourcePost.imageUrl}
                alt=""
                fill
                priority
                aria-hidden="true"
                className="object-cover object-center opacity-15 blur-[3px] scale-105 pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#080b11]/95 via-[#0b101b]/85 to-[#0b101b]/95 pointer-events-none" />
            </>
          )}

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
            {/* Top Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs">
              <nav className="flex items-center gap-2 text-slate-400">
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
                <span className="text-slate-600">/</span>
                <Link href="/forum" className="hover:text-white transition-colors">
                  Forum
                </Link>
                <span className="text-slate-600">/</span>
                <span className="text-blue-400 font-semibold">{thread.category}</span>
              </nav>
              <Link
                href="/forum"
                className="text-slate-400 hover:text-blue-400 transition-colors font-medium"
              >
                &larr; All Forum Threads
              </Link>
            </div>

            {/* Compact Game Channel Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                {/* Game Thumbnail */}
                {sourcePost?.imageUrl ? (
                  <div className="relative w-24 sm:w-32 aspect-[16/10] rounded-xl overflow-hidden border border-white/15 bg-[#080b11] flex-shrink-0 shadow-lg">
                    <Image
                      src={sourcePost.imageUrl}
                      alt={sourcePost.title || thread.title}
                      fill
                      priority
                      sizes="128px"
                      className="object-cover object-top"
                    />
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-black text-xl flex-shrink-0">
                    #
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Community Forum
                    </span>
                    {thread.isPinned && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-300">
                        Pinned
                      </span>
                    )}
                    {thread.gameTag && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/[0.06] text-slate-300">
                        #{thread.gameTag}
                      </span>
                    )}
                  </div>

                  <h1 className="text-xl sm:text-2xl lg:text-[28px] font-black text-white tracking-tight leading-snug">
                    {thread.title}
                  </h1>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span className="text-blue-400 font-bold">{topics.length} Topics</span>
                    <span className="text-slate-600">&bull;</span>
                    <span className="text-slate-200 font-semibold">
                      {replies.length + totalTopicComments} Comments
                    </span>
                    <span className="text-slate-600">&bull;</span>
                    <span>Discuss, debate &amp; vote</span>
                  </div>
                </div>
              </div>

              {/* Forum Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/25 transition cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Start a Topic</span>
                </button>
                {sourcePost && (
                  <Link
                    href={sourcePost.href}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-semibold transition"
                  >
                    <span>Read Article</span>
                    <span>&rarr;</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Main Forum Feed Column (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Compact Discussion Prompt Strip (Replaces giant article card) */}
              <div className="rounded-2xl bg-[#0c111b] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xs font-black text-white">
                      {thread.author.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs text-slate-400">
                      Discussion opened by{" "}
                      <strong className="text-slate-200 font-semibold">{thread.author.name}</strong>
                      {" "}&bull; {thread.createdAt}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleVote({
                          key: `thread:${thread.slug}`,
                          targetType: "thread",
                          choice: "like",
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        threadVote === "like"
                          ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                          : "bg-white/[0.03] border-white/[0.08] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                      }`}
                      title="Like discussion"
                    >
                      <ThumbsUpIcon className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">{thread.likes || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleVote({
                          key: `thread:${thread.slug}`,
                          targetType: "thread",
                          choice: "dislike",
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        threadVote === "dislike"
                          ? "bg-rose-500/15 border-rose-400/50 text-rose-300"
                          : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                      }`}
                      title="Dislike discussion"
                    >
                      <ThumbsDownIcon className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">{thread.dislikes || 0}</span>
                    </button>
                  </div>
                </div>

                {/* Quick reaction pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.05]">
                  {(
                    [
                      { id: "hype", label: "Hype", emoji: "🔥", activeClass: "bg-amber-500/15 border-amber-500/40 text-amber-300" },
                      { id: "playedIt", label: "Played It", emoji: "🎮", activeClass: "bg-blue-500/15 border-blue-500/40 text-blue-300" },
                      { id: "insightful", label: "Insightful", emoji: "💡", activeClass: "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" },
                      { id: "rip", label: "RIP", emoji: "💀", activeClass: "bg-rose-500/15 border-rose-500/40 text-rose-300" },
                    ] as const
                  ).map((rx) => (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => handleToggleReaction(rx.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                        userReactions[rx.id]
                          ? rx.activeClass
                          : "bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-white hover:bg-white/[0.06]"
                      }`}
                    >
                      <span>{rx.emoji}</span>
                      <span>{rx.label}</span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {reactions[rx.id]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* GENERAL DISCUSSION COMPOSER & COMMENTS */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    <span>Live Discussion Feed</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-600/15 text-blue-400 font-mono">
                      {replies.length}
                    </span>
                  </h2>
                </div>

                {/* Reply Composer (always visible; login checked on submit) */}
                <div className="rounded-2xl bg-[#0c111b] border border-white/[0.08] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    {authUser ? (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-[10px] font-bold text-white">
                          {authUserName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs text-slate-300">
                          Commenting as <strong className="text-white">{authUserName}</strong>
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>Commenting as Guest.</span>
                        <Link
                          href={`/login?callbackUrl=${encodeURIComponent(`/forum/${thread.slug}`)}`}
                          className="text-blue-400 hover:text-blue-300 font-semibold underline underline-offset-2"
                        >
                          Sign in
                        </Link>
                      </div>
                    )}

                    <div className="flex items-center gap-1 bg-[#080b11] border border-white/[0.07] rounded-lg p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setReplyTab("write")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          replyTab === "write" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTab("preview")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          replyTab === "preview" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>

                  {replySuccess && (
                    <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                      Comment posted!
                    </div>
                  )}
                  {replyAuthNotice && (
                    <div className="mb-3 p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                      <span>You need to log in to post a comment.</span>
                      <Link
                        href={`/login?callbackUrl=${encodeURIComponent(`/forum/${thread.slug}`)}`}
                        className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
                      >
                        Sign in &rarr;
                      </Link>
                    </div>
                  )}
                  {replyError && (
                    <div className="mb-3 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                      {replyError}
                    </div>
                  )}

                  <form onSubmit={handleSubmitReply} className="space-y-3">
                    {replyTab === "write" ? (
                      <textarea
                        required
                        rows={3}
                        value={replyContent}
                        onChange={(e) => {
                          setReplyContent(e.target.value);
                          if (replyAuthNotice) setReplyAuthNotice(false);
                        }}
                        placeholder="Share your thoughts on this thread..."
                        className="w-full p-3.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 leading-relaxed transition"
                      />
                    ) : (
                      <div className="min-h-[88px] p-3.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-slate-300">
                        {replyContent.trim() ? (
                          renderFormattedContent(replyContent)
                        ) : (
                          <span className="text-slate-500">Nothing to preview yet.</span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-500">
                        Markdown supported &bull; Use <code className="text-slate-400">&gt;!spoiler!&lt;</code> for spoilers
                      </span>
                      <button
                        type="submit"
                        disabled={isSubmittingReply || !replyContent.trim()}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition cursor-pointer"
                      >
                        {isSubmittingReply ? "Posting..." : "Post Comment"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Comment list */}
                {replies.length === 0 ? (
                  <div className="rounded-2xl bg-[#0c111b]/60 border border-dashed border-white/10 p-8 text-center">
                    <p className="text-sm font-semibold text-slate-300">No comments yet</p>
                    <p className="text-xs text-slate-500 mt-1">Be the first to share your take above.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {replies.map((reply) => {
                      const rKey = `reply:${reply.id}`;
                      const rVote = userVotes[rKey] || null;
                      return (
                        <div
                          key={reply.id}
                          className="rounded-2xl bg-[#0c111b] border border-white/[0.06] hover:border-white/[0.12] transition p-5 flex gap-3.5"
                        >
                          <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-xs font-black text-blue-300 flex-shrink-0">
                            {reply.author.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-white">{reply.author.name}</span>
                              {reply.author.badge && (
                                <span
                                  className="px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white"
                                  style={{ backgroundColor: reply.author.badgeColor || "#2563eb" }}
                                >
                                  {reply.author.badge}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-500">&bull; {reply.createdAt}</span>
                            </div>
                            <div className="text-sm text-slate-300 leading-relaxed">
                              {renderFormattedContent(reply.content)}
                            </div>
                            <div className="pt-1.5 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleVote({
                                    key: rKey,
                                    targetType: "reply",
                                    choice: "like",
                                    commentId: reply.id,
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                  rVote === "like"
                                    ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                                    : "bg-white/[0.02] border-white/[0.07] text-slate-400 hover:text-white"
                                }`}
                              >
                                <ThumbsUpIcon className="w-3 h-3" />
                                <span className="font-mono tabular-nums">{reply.likes || 0}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleVote({
                                    key: rKey,
                                    targetType: "reply",
                                    choice: "dislike",
                                    commentId: reply.id,
                                  })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                  rVote === "dislike"
                                    ? "bg-rose-500/15 border-rose-400/50 text-rose-300"
                                    : "bg-white/[0.02] border-white/[0.07] text-slate-400 hover:text-rose-200"
                                }`}
                              >
                                <ThumbsDownIcon className="w-3 h-3" />
                                <span className="font-mono tabular-nums">{reply.dislikes || 0}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Sticky Right Sidebar: Community Topics (5 cols) */}
            <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
              {/* COMMUNITY TOPICS CARD */}
              <section className="rounded-2xl bg-[#0c111b] border border-white/[0.08] overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-white/[0.06] space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                      <span>Community Topics</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-600/15 text-blue-400 font-mono">
                        {topics.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsTopicModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow-sm transition cursor-pointer whitespace-nowrap"
                    >
                      + New Topic
                    </button>
                  </div>

                  {/* Search */}
                  <div className="relative">
                    <svg
                      className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Search topics..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#080b11] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
                    />
                  </div>

                  {/* Sort pills */}
                  <div className="grid grid-cols-3 gap-1 bg-[#080b11] border border-white/[0.06] rounded-lg p-1 text-[11px] font-semibold">
                    {(
                      [
                        { id: "latest", label: "Latest" },
                        { id: "liked", label: "Most Liked" },
                        { id: "discussed", label: "Most Active" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTopicSort(s.id)}
                        className={`px-2 py-1.5 rounded-md text-center transition cursor-pointer whitespace-nowrap ${
                          topicSort === s.id
                            ? "bg-blue-600 text-white shadow-sm"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Topic List */}
                <div className="p-3 sm:p-4 space-y-3 max-h-[68vh] overflow-y-auto">
                  {filteredTopics.length === 0 ? (
                    <div className="py-8 px-3 text-center space-y-2.5">
                      <p className="text-xs font-bold text-slate-200">
                        {topicSearch ? "No matching topics" : "No topics started yet"}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {topicSearch
                          ? "Try another keyword."
                          : "Start the first topic for this thread so others can join in."}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTopicSearch("");
                          setIsTopicModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
                      >
                        + Create first topic
                      </button>
                    </div>
                  ) : (
                    filteredTopics.map((topic) => {
                      const isExpanded = Boolean(expandedTopicIds[topic.id]);
                      const tVote = userVotes[`topic:${topic.id}`] || null;
                      const comments = topic.comments || [];

                      return (
                        <div
                          key={topic.id}
                          className="rounded-xl bg-[#080b11] border border-white/[0.06] hover:border-blue-500/30 transition overflow-hidden"
                        >
                          <div className="p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-400 truncate">
                                <strong className="text-slate-200 font-semibold">{topic.author.name}</strong>
                                {" "}&bull; {topic.createdAt}
                              </span>
                              {topic.tag && (
                                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-300">
                                  {topic.tag}
                                </span>
                              )}
                            </div>

                            <h3
                              onClick={() =>
                                setExpandedTopicIds((prev) => ({
                                  ...prev,
                                  [topic.id]: !isExpanded,
                                }))
                              }
                              className="text-sm font-bold text-white hover:text-blue-400 transition cursor-pointer leading-snug"
                            >
                              {topic.title}
                            </h3>

                            <div className="text-xs text-slate-400 line-clamp-3">
                              {renderFormattedContent(topic.content)}
                            </div>

                            <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVote({
                                      key: `topic:${topic.id}`,
                                      targetType: "topic",
                                      choice: "like",
                                      topicId: topic.id,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                    tVote === "like"
                                      ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                                      : "bg-white/[0.02] border-white/[0.07] text-slate-400 hover:text-white"
                                  }`}
                                >
                                  <ThumbsUpIcon className="w-3 h-3" />
                                  <span className="font-mono tabular-nums">{topic.likes || 0}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVote({
                                      key: `topic:${topic.id}`,
                                      targetType: "topic",
                                      choice: "dislike",
                                      topicId: topic.id,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                    tVote === "dislike"
                                      ? "bg-rose-500/15 border-rose-400/50 text-rose-300"
                                      : "bg-white/[0.02] border-white/[0.07] text-slate-400 hover:text-rose-200"
                                  }`}
                                >
                                  <ThumbsDownIcon className="w-3 h-3" />
                                  <span className="font-mono tabular-nums">{topic.dislikes || 0}</span>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTopicIds((prev) => ({
                                    ...prev,
                                    [topic.id]: !isExpanded,
                                  }))
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                  isExpanded
                                    ? "bg-blue-600/20 text-blue-300"
                                    : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                                }`}
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span>{comments.length}</span>
                              </button>
                            </div>
                          </div>

                          {/* Expanded Topic Comments */}
                          {isExpanded && (
                            <div className="bg-[#0c111b] border-t border-white/[0.06] p-3.5 space-y-3">
                              {comments.length === 0 ? (
                                <p className="text-[11px] text-slate-500 text-center py-1">
                                  No comments yet. Be the first!
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  {comments.map((c) => {
                                    const cKey = `topic-comment:${topic.id}:${c.id}`;
                                    const cVote = userVotes[cKey] || null;
                                    return (
                                      <div
                                        key={c.id}
                                        className="rounded-lg bg-[#080b11] border border-white/[0.05] p-2.5 space-y-1"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[11px] font-bold text-slate-200 truncate">
                                            {c.author.name}
                                          </span>
                                          <span className="text-[10px] text-slate-500 flex-shrink-0">
                                            {c.createdAt}
                                          </span>
                                        </div>
                                        <div className="text-xs text-slate-300 leading-relaxed">
                                          {renderFormattedContent(c.content)}
                                        </div>
                                        <div className="pt-1 flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleVote({
                                                key: cKey,
                                                targetType: "topic-comment",
                                                choice: "like",
                                                topicId: topic.id,
                                                commentId: c.id,
                                              })
                                            }
                                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                                              cVote === "like"
                                                ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                                                : "border-white/[0.06] text-slate-400 hover:text-white"
                                            }`}
                                          >
                                            <ThumbsUpIcon className="w-2.5 h-2.5" />
                                            <span className="font-mono">{c.likes || 0}</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleVote({
                                                key: cKey,
                                                targetType: "topic-comment",
                                                choice: "dislike",
                                                topicId: topic.id,
                                                commentId: c.id,
                                              })
                                            }
                                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition cursor-pointer ${
                                              cVote === "dislike"
                                                ? "bg-rose-500/15 border-rose-400/50 text-rose-300"
                                                : "border-white/[0.06] text-slate-400 hover:text-rose-200"
                                            }`}
                                          >
                                            <ThumbsDownIcon className="w-2.5 h-2.5" />
                                            <span className="font-mono">{c.dislikes || 0}</span>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              <form
                                onSubmit={(e) => handlePostTopicComment(e, topic.id)}
                                className="space-y-2 pt-2 border-t border-white/[0.05]"
                              >
                                {!currentGamer && (
                                  <div className="flex items-center justify-between gap-2">
                                    <input
                                      type="text"
                                      value={topicCommentAuthors[topic.id] || ""}
                                      onChange={(e) =>
                                        setTopicCommentAuthors((prev) => ({
                                          ...prev,
                                          [topic.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="GamerTag (optional)"
                                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#080b11] border border-white/[0.08] text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                    />
                                    <button
                                      type="button"
                                      onClick={openAuthModal}
                                      className="text-[10px] font-semibold text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap"
                                    >
                                      Sign in
                                    </button>
                                  </div>
                                )}
                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    required
                                    value={topicCommentDrafts[topic.id] || ""}
                                    onChange={(e) =>
                                      setTopicCommentDrafts((prev) => ({
                                        ...prev,
                                        [topic.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Reply to topic..."
                                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[#080b11] border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                  />
                                  <button
                                    type="submit"
                                    disabled={
                                      postingTopicComment[topic.id] ||
                                      !(topicCommentDrafts[topic.id] || "").trim()
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer flex-shrink-0"
                                  >
                                    {postingTopicComment[topic.id] ? "..." : "Send"}
                                  </button>
                                </div>
                              </form>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Subtle guidelines card */}
              <div className="rounded-2xl bg-[#0c111b] border border-white/[0.06] p-4 space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Community Guidelines
                </h3>
                <ul className="space-y-1 text-[11px] text-slate-500 leading-relaxed">
                  <li>&bull; Keep discussions respectful and on-topic.</li>
                  <li>&bull; Hide spoilers using <code className="text-blue-400">&gt;!spoiler!&lt;</code>.</li>
                  <li>&bull; Vote on helpful topics and comments.</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* CREATE TOPIC MODAL */}
      {isTopicModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTopicModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#0e131f] border border-blue-500/30 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 bg-[#0b0f19] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wide">
                  Create a Topic
                </h3>
                <p className="text-[11px] text-slate-400 truncate max-w-sm">
                  On: {thread.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTopicModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTopic} className="p-5 space-y-4">
              {topicError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
                  {topicError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Topic Title
                </label>
                <input
                  type="text"
                  required
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  placeholder="e.g. Best build for early game boss fights?"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Tag
                  </label>
                  <select
                    value={newTopicTag}
                    onChange={(e) => setNewTopicTag(e.target.value as TopicTag)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    {TOPIC_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {!currentGamer && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Your GamerTag (optional)
                    </label>
                    <input
                      type="text"
                      value={newTopicAuthor}
                      onChange={(e) => setNewTopicAuthor(e.target.value)}
                      placeholder="GamerPlayer"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Topic Details
                </label>
                <textarea
                  required
                  rows={5}
                  value={newTopicContent}
                  onChange={(e) => setNewTopicContent(e.target.value)}
                  placeholder="Describe your question, theory, tip, or discussion point..."
                  className="w-full p-3.5 rounded-xl bg-[#080b11] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingTopic}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition cursor-pointer"
                >
                  {isCreatingTopic ? "Publishing..." : "Publish Topic"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
