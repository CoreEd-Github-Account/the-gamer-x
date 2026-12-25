"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import { ForumThread, ForumReply, ForumTopic } from "../../../types";
import { useGamerAuth } from "../../../context/GamerAuthContext";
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
  const [replyAuthor, setReplyAuthor] = useState("");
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

    setIsSubmittingReply(true);

    const authorDisplay = currentGamer
      ? currentGamer.displayName || currentGamer.username
      : replyAuthor.trim() || "GamerPlayer";

    const optimisticReply: ForumReply = {
      id: `rep-${Date.now()}`,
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
      createdAt: "Just now",
      content: replyContent.trim(),
      upvotes: 1,
      likes: 0,
      dislikes: 0,
    };

    setReplies((prev) => [...prev, optimisticReply]);
    const savedContent = replyContent.trim();
    setReplyContent("");
    setReplyAuthor("");
    setReplySuccess(true);

    try {
      const res = await fetch(`/api/forum/threads/${thread.slug}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: savedContent,
          authorName: authorDisplay,
        }),
      });
      const data = await res.json();
      if (data.success && data.reply) {
        setReplies((prev) =>
          prev.map((r) => (r.id === optimisticReply.id ? data.reply : r))
        );
      }
    } catch {
      // Keep optimistic reply
    } finally {
      setIsSubmittingReply(false);
      setTimeout(() => setReplySuccess(false), 3000);
    }
  };

  const threadVote = userVotes[`thread:${thread.slug}`] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#080b11] text-[#f8fafc]">
      <Header />

      <main className="flex-1 pb-20">
        {/* Breadcrumb Header */}
        <div className="border-b border-white/10 bg-[#0b0f19]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <span>/</span>
              <Link href="/forum" className="hover:text-white transition-colors">
                Forum
              </Link>
              <span>/</span>
              <span className="text-slate-500">{thread.category}</span>
              <span>/</span>
              <span className="text-white font-medium truncate max-w-xs sm:max-w-md">
                {thread.title}
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Column (8 cols) */}
            <div className="lg:col-span-7 space-y-8">
              {/* Original Discussion Hub Card */}
              <article className="rounded-2xl bg-[#0e131f] border border-white/10 overflow-hidden shadow-xl">
                <div className="p-5 sm:p-6 border-b border-white/10 bg-gradient-to-r from-[#121929] to-[#0e131f]">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {thread.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/40">
                        📌 Pinned Discussion
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-white/5">
                      {thread.category}
                    </span>
                    {thread.gameTag && (
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-900/40 text-blue-300 border border-blue-500/20">
                        #{thread.gameTag}
                      </span>
                    )}
                  </div>

                  <div>
                    <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
                      {thread.title}
                    </h1>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span>Started {thread.createdAt}</span>
                      <span>&bull;</span>
                      <span>{topics.length} topics</span>
                      <span>&bull;</span>
                      <span>{replies.length + totalTopicComments} comments</span>
                    </div>
                  </div>
                </div>

                {/* OP Body */}
                <div className="grid grid-cols-1 sm:grid-cols-12 p-5 sm:p-6 gap-6">
                  <div className="sm:col-span-3 sm:border-r sm:border-white/5 sm:pr-4 flex flex-row sm:flex-col items-center sm:items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-lg font-black text-white shadow-md shadow-blue-500/20">
                      {thread.author.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">{thread.author.name}</p>
                      {thread.author.badge && (
                        <span
                          className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold text-white"
                          style={{ backgroundColor: thread.author.badgeColor || "#2563eb" }}
                        >
                          {thread.author.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-9 space-y-3">
                    {sourcePost && (
                      <Link
                        href={sourcePost.href}
                        className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-blue-500/30 bg-blue-500/5 hover:bg-blue-500/10 px-4 py-3 transition-colors group"
                      >
                        <div className="min-w-0">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-blue-400">
                            Discussing {sourcePost.label}
                          </span>
                          <span className="block text-xs sm:text-sm font-bold text-white truncate">
                            {sourcePost.title}
                          </span>
                        </div>
                        <span className="flex-shrink-0 text-xs font-bold text-blue-400 group-hover:text-blue-300">
                          Read article &rarr;
                        </span>
                      </Link>
                    )}

                    <div className="prose prose-invert max-w-none">
                      {renderFormattedContent(thread.content)}
                    </div>

                    {/* Reactions + Like / Dislike */}
                    <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            { id: "hype", label: "Hype", emoji: "🔥", activeClass: "bg-amber-500/20 border-amber-500 text-amber-300" },
                            { id: "playedIt", label: "Played It", emoji: "🎮", activeClass: "bg-blue-500/20 border-blue-500 text-blue-300" },
                            { id: "insightful", label: "Insightful", emoji: "💡", activeClass: "bg-emerald-500/20 border-emerald-500 text-emerald-300" },
                            { id: "rip", label: "RIP", emoji: "💀", activeClass: "bg-rose-500/20 border-rose-500 text-rose-300" },
                          ] as const
                        ).map((rx) => (
                          <button
                            key={rx.id}
                            type="button"
                            onClick={() => handleToggleReaction(rx.id)}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              userReactions[rx.id]
                                ? rx.activeClass
                                : "bg-[#090d16] border-white/10 text-slate-400 hover:text-white"
                            }`}
                          >
                            <span>{rx.emoji}</span>
                            <span className="hidden sm:inline">{rx.label}</span>
                            <span className="text-[11px] font-mono text-slate-300">
                              {reactions[rx.id]}
                            </span>
                          </button>
                        ))}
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
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            threadVote === "like"
                              ? "bg-blue-600/25 border-blue-500 text-blue-300"
                              : "bg-[#090d16] border-white/10 text-slate-300 hover:border-blue-500/40 hover:text-white"
                          }`}
                          title="Like"
                        >
                          <ThumbsUpIcon />
                          <span className="font-mono">{thread.likes || 0}</span>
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
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            threadVote === "dislike"
                              ? "bg-rose-500/20 border-rose-500 text-rose-300"
                              : "bg-[#090d16] border-white/10 text-slate-400 hover:border-rose-500/40 hover:text-rose-200"
                          }`}
                          title="Dislike"
                        >
                          <ThumbsDownIcon />
                          <span className="font-mono">{thread.dislikes || 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>

              {/* GENERAL REPLIES (Synced with article LiveCommentsSection) */}
              <section className="space-y-4 pt-4 border-t border-white/10">
                <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <span>General Comments</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-600/20 text-blue-400 border border-blue-500/30 font-mono">
                    {replies.length}
                  </span>
                </h2>

                {replies.map((reply) => {
                  const rKey = `reply:${reply.id}`;
                  const rVote = userVotes[rKey] || null;
                  return (
                    <div
                      key={reply.id}
                      className="rounded-2xl bg-[#0e131f] border border-white/10 p-4 sm:p-5 flex gap-3.5"
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600/40 to-slate-800 border border-blue-500/20 flex items-center justify-center text-sm font-black text-white flex-shrink-0">
                        {reply.author.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-white">{reply.author.name}</span>
                          {reply.author.badge && (
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                              style={{ backgroundColor: reply.author.badgeColor || "#2563eb" }}
                            >
                              {reply.author.badge}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">&bull; {reply.createdAt}</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {renderFormattedContent(reply.content)}
                        </div>
                        <div className="pt-1 flex items-center gap-1.5">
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
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                              rVote === "like"
                                ? "bg-blue-600/25 border-blue-500 text-blue-300"
                                : "bg-[#080b11] border-white/10 text-slate-400 hover:text-white"
                            }`}
                          >
                            <ThumbsUpIcon className="w-3 h-3" />
                            <span className="font-mono">{reply.likes || 0}</span>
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
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                              rVote === "dislike"
                                ? "bg-rose-500/20 border-rose-500 text-rose-300"
                                : "bg-[#080b11] border-white/10 text-slate-400 hover:text-rose-200"
                            }`}
                          >
                            <ThumbsDownIcon className="w-3 h-3" />
                            <span className="font-mono">{reply.dislikes || 0}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* General Reply Composer */}
                <div className="rounded-2xl bg-[#0e131f] border border-blue-500/30 p-5 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-white">
                      Add a General Comment
                    </h3>
                    <div className="flex items-center gap-1 bg-[#080b11] border border-white/10 rounded-lg p-1 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setReplyTab("write")}
                        className={`px-2.5 py-1 rounded transition cursor-pointer ${
                          replyTab === "write" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTab("preview")}
                        className={`px-2.5 py-1 rounded transition cursor-pointer ${
                          replyTab === "preview" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>

                  {replySuccess && (
                    <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                      ✓ Comment posted!
                    </div>
                  )}

                  <form onSubmit={handleSubmitReply} className="space-y-3">
                    {!currentGamer && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={replyAuthor}
                          onChange={(e) => setReplyAuthor(e.target.value)}
                          placeholder="Your GamerTag (optional)"
                          className="w-full sm:w-64 px-3.5 py-2 rounded-lg bg-[#080b11] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={openAuthModal}
                          className="text-xs font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer"
                        >
                          Sign in or 1-Click Demo &rarr;
                        </button>
                      </div>
                    )}

                    {replyTab === "write" ? (
                      <textarea
                        required
                        rows={3}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="Share a quick comment on this post..."
                        className="w-full p-3 rounded-xl bg-[#080b11] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 leading-relaxed"
                      />
                    ) : (
                      <div className="min-h-[84px] p-3 rounded-xl bg-[#080b11] border border-white/10 text-xs sm:text-sm text-slate-300">
                        {replyContent.trim() ? (
                          renderFormattedContent(replyContent)
                        ) : (
                          <span className="text-slate-500">Nothing to preview yet.</span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end">
                      <button
                        type="submit"
                        disabled={isSubmittingReply || !replyContent.trim()}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition cursor-pointer"
                      >
                        {isSubmittingReply ? "Posting..." : "Post Comment"}
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </div>

            {/* Sidebar (4 cols) */}
            <aside className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl bg-[#0e131f] border border-blue-500/30 p-5 space-y-3">
                <span className="inline-block text-[10px] font-black uppercase tracking-wider text-blue-400">
                  Community Stats
                </span>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl bg-[#080b11] border border-white/5 p-3">
                    <div className="text-lg font-black text-blue-400 font-mono">{topics.length}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Topics</div>
                  </div>
                  <div className="rounded-xl bg-[#080b11] border border-white/5 p-3">
                    <div className="text-lg font-black text-emerald-400 font-mono">
                      {replies.length + totalTopicComments}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Comments</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(true)}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/25 transition cursor-pointer"
                >
                  + Start a New Topic
                </button>
              </div>

              {/* COMMUNITY TOPICS SECTION */}
              <section className="space-y-4">
                <div>
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <span>Community Topics</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-600/20 text-blue-400 border border-blue-500/30 font-mono">
                      {topics.length}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Start a topic on this post or join an active discussion below.
                  </p>
                </div>

                {/* Search & Sort bar */}
                <div className="rounded-xl bg-[#0e131f] border border-white/10 p-3 flex flex-col items-stretch gap-3">
                  <div className="relative w-full">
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
                      placeholder="Search topics by title, tag, or gamer..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#080b11] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1 w-full bg-[#080b11] border border-white/10 rounded-lg p-1 text-[11px] font-bold">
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
                        className={`px-2 py-1.5 rounded text-center transition cursor-pointer whitespace-nowrap ${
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

                {/* Topic Cards */}
                {filteredTopics.length === 0 ? (
                  <div className="rounded-2xl bg-[#0e131f] border border-dashed border-blue-500/30 p-10 text-center space-y-3">
                    <p className="text-sm font-bold text-white">
                      {topicSearch ? "No matching topics found" : "No topics started yet"}
                    </p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      {topicSearch
                        ? "Try a different keyword or clear your search filter."
                        : "Be the first gamer to create a topic for this game — others can join in, like, dislike, and comment!"}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTopicSearch("");
                        setIsTopicModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <span>+ Create the first topic</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredTopics.map((topic) => {
                      const isExpanded = Boolean(expandedTopicIds[topic.id]);
                      const tVote = userVotes[`topic:${topic.id}`] || null;
                      const comments = topic.comments || [];

                      return (
                        <div
                          key={topic.id}
                          className="rounded-2xl bg-[#0e131f] border border-white/10 hover:border-blue-500/30 transition overflow-hidden shadow-lg"
                        >
                          <div className="p-5 space-y-3">
                            {/* Author + Tag */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-xs font-black text-white flex-shrink-0">
                                  {topic.author.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-white truncate">
                                      {topic.author.name}
                                    </span>
                                    {topic.author.badge && (
                                      <span
                                        className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                                        style={{ backgroundColor: topic.author.badgeColor || "#2563eb" }}
                                      >
                                        {topic.author.badge}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-500">
                                    {topic.createdAt}
                                  </span>
                                </div>
                              </div>

                              {topic.tag && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/30">
                                  {topic.tag}
                                </span>
                              )}
                            </div>

                            {/* Topic Title & Body */}
                            <div>
                              <h3
                                onClick={() =>
                                  setExpandedTopicIds((prev) => ({
                                    ...prev,
                                    [topic.id]: !isExpanded,
                                  }))
                                }
                                className="text-base font-bold text-white hover:text-blue-400 transition cursor-pointer"
                              >
                                {topic.title}
                              </h3>
                              <div className="mt-1.5">{renderFormattedContent(topic.content)}</div>
                            </div>

                            {/* Action Row: Like / Dislike / Join & Comment */}
                            <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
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
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                    tVote === "like"
                                      ? "bg-blue-600/25 border-blue-500 text-blue-300"
                                      : "bg-[#080b11] border-white/10 text-slate-300 hover:border-blue-500/40 hover:text-white"
                                  }`}
                                >
                                  <ThumbsUpIcon />
                                  <span className="font-mono">{topic.likes || 0}</span>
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
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                    tVote === "dislike"
                                      ? "bg-rose-500/20 border-rose-500 text-rose-300"
                                      : "bg-[#080b11] border-white/10 text-slate-400 hover:border-rose-500/40 hover:text-rose-200"
                                  }`}
                                >
                                  <ThumbsDownIcon />
                                  <span className="font-mono">{topic.dislikes || 0}</span>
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
                                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                  isExpanded
                                    ? "bg-blue-600/20 border-blue-500/40 text-blue-300"
                                    : "bg-[#080b11] border-white/10 text-slate-300 hover:border-blue-500/40 hover:text-white"
                                }`}
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span>
                                  {isExpanded
                                    ? `Hide Comments (${comments.length})`
                                    : `Join & Comment (${comments.length})`}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Expanded Topic Comments */}
                          {isExpanded && (
                            <div className="bg-[#090d16] border-t border-white/10 p-4 sm:p-5 space-y-4">
                              {comments.length === 0 ? (
                                <p className="text-xs text-slate-500 text-center py-2">
                                  No comments on this topic yet. Join the conversation!
                                </p>
                              ) : (
                                <div className="space-y-3">
                                  {comments.map((c) => {
                                    const cKey = `topic-comment:${topic.id}:${c.id}`;
                                    const cVote = userVotes[cKey] || null;

                                    return (
                                      <div
                                        key={c.id}
                                        className="rounded-xl bg-[#0e131f] border border-white/5 p-3.5 flex gap-3"
                                      >
                                        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-blue-500/20 flex items-center justify-center text-xs font-black text-blue-300 flex-shrink-0">
                                          {c.author.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-xs font-bold text-white">
                                              {c.author.name}
                                            </span>
                                            {c.author.badge && (
                                              <span
                                                className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                                                style={{ backgroundColor: c.author.badgeColor || "#2563eb" }}
                                              >
                                                {c.author.badge}
                                              </span>
                                            )}
                                            <span className="text-[10px] text-slate-500">
                                              {c.createdAt}
                                            </span>
                                          </div>
                                          <div className="text-xs text-slate-300">
                                            {renderFormattedContent(c.content)}
                                          </div>
                                          <div className="pt-1 flex items-center gap-1.5">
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
                                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                                                cVote === "like"
                                                  ? "bg-blue-600/25 border-blue-500 text-blue-300"
                                                  : "bg-[#080b11] border-white/10 text-slate-400 hover:text-white"
                                              }`}
                                            >
                                              <ThumbsUpIcon className="w-3 h-3" />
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
                                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                                                cVote === "dislike"
                                                  ? "bg-rose-500/20 border-rose-500 text-rose-300"
                                                  : "bg-[#080b11] border-white/10 text-slate-400 hover:text-rose-200"
                                              }`}
                                            >
                                              <ThumbsDownIcon className="w-3 h-3" />
                                              <span className="font-mono">{c.dislikes || 0}</span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Add comment to topic */}
                              <form
                                onSubmit={(e) => handlePostTopicComment(e, topic.id)}
                                className="space-y-2.5 pt-2 border-t border-white/5"
                              >
                                {!currentGamer && (
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <input
                                      type="text"
                                      value={topicCommentAuthors[topic.id] || ""}
                                      onChange={(e) =>
                                        setTopicCommentAuthors((prev) => ({
                                          ...prev,
                                          [topic.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Your GamerTag (optional)"
                                      className="w-full sm:w-56 px-3 py-1.5 rounded-lg bg-[#0e131f] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                    />
                                    <button
                                      type="button"
                                      onClick={openAuthModal}
                                      className="text-[11px] font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer"
                                    >
                                      Sign in / Join
                                    </button>
                                  </div>
                                )}
                                <div className="flex flex-col sm:flex-row gap-2">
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
                                    placeholder="Write a comment on this topic..."
                                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#0e131f] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                  />
                                  <button
                                    type="submit"
                                    disabled={
                                      postingTopicComment[topic.id] ||
                                      !(topicCommentDrafts[topic.id] || "").trim()
                                    }
                                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer flex-shrink-0"
                                  >
                                    {postingTopicComment[topic.id] ? "Posting..." : "Comment"}
                                  </button>
                                </div>
                              </form>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {sourcePost && (
                <div className="rounded-2xl bg-[#0e131f] border border-white/10 p-5 space-y-3">
                  <span className="inline-block text-[10px] font-black uppercase tracking-wider text-blue-400">
                    Linked {sourcePost.label}
                  </span>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {sourcePost.title}
                  </h3>
                  <Link
                    href={sourcePost.href}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    <span>&larr; Back to full article</span>
                  </Link>
                </div>
              )}

              <div className="rounded-2xl bg-[#0e131f] border border-white/10 p-5 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  Forum Guidelines
                </h3>
                <ul className="space-y-2 text-xs text-slate-400 leading-relaxed">
                  <li>&bull; Any gamer can create a topic and invite others to discuss.</li>
                  <li>&bull; Wrap spoilers in <code className="text-blue-400">&gt;!spoiler!&lt;</code> tags.</li>
                  <li>&bull; Use Like / Dislike to surface helpful topics and comments.</li>
                </ul>
                <Link
                  href="/forum"
                  className="inline-flex items-center gap-1.5 pt-2 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                >
                  <span>&larr; Browse all forum threads</span>
                </Link>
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
