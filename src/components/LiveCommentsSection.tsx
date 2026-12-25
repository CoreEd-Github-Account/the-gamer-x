"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "../lib/authClient";
import { ForumReply } from "../types";

interface LiveCommentsSectionProps {
  postSlug: string;
  postTitle: string;
  category?: string;
}

export const LiveCommentsSection: React.FC<LiveCommentsSectionProps> = ({
  postSlug,
  postTitle,
  category = "Gaming",
}) => {
  const { data: session, isPending: isSessionPending } = useSession();
  const currentUser = session?.user;
  const userDisplayName =
    currentUser?.name?.trim() || currentUser?.email?.split("@")[0] || "Member";

  const [comments, setComments] = useState<ForumReply[]>([]);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState(false);
  const [authNotice, setAuthNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Target thread slug (linked to forum)
  const threadSlug = postSlug;

  useEffect(() => {
    // Attempt to load existing replies for this slug from API
    fetch(`/api/forum/threads/${threadSlug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.thread && Array.isArray(data.thread.replies)) {
          setComments(data.thread.replies);
        } else {
          // Provide default starter comment
          setComments([
            {
              id: `starter-${postSlug}`,
              author: {
                name: "TheGamerX_Bot",
                badge: "Staff",
                badgeColor: "#2563eb",
                postCount: 500,
              },
              createdAt: "Earlier today",
              content: `Welcome to the discussion for **${postTitle}**! What are your impressions on this development? Keep it civil and respect fellow gamers.`,
              upvotes: 8,
            },
          ]);
        }
      })
      .catch(() => {
        setComments([
          {
            id: `starter-${postSlug}`,
            author: {
              name: "TheGamerX_Bot",
              badge: "Staff",
              badgeColor: "#2563eb",
              postCount: 500,
            },
            createdAt: "Earlier today",
            content: `Welcome to the discussion for **${postTitle}**! What are your impressions on this development? Keep it civil and respect fellow gamers.`,
            upvotes: 8,
          },
        ]);
      });
  }, [threadSlug, postTitle, postSlug]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || isSubmitting) return;

    if (!currentUser) {
      setAuthNotice(true);
      setErrorMsg(null);
      return;
    }

    setAuthNotice(false);
    setIsSubmitting(true);
    setErrorMsg(null);
    const saved = commentText.trim();

    try {
      const res = await fetch(`/api/forum/threads/${threadSlug}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: saved }),
      });

      const data = await res.json().catch(() => null);
      if (res.status === 401) {
        setAuthNotice(true);
        return;
      }
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.message || "Failed to post comment.");
        return;
      }

      if (data.reply) {
        setComments((prev) => [...prev, data.reply]);
      } else {
        setComments((prev) => [
          ...prev,
          {
            id: `comm-${Date.now()}`,
            author: {
              name: userDisplayName,
              badge: "Member",
              badgeColor: "#2563eb",
              postCount: 1,
            },
            createdAt: "Just now",
            content: saved,
            upvotes: 1,
          },
        ]);
      }
      setCommentText("");
      setSuccessNotice(true);
      setTimeout(() => setSuccessNotice(false), 3000);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mt-6 pt-5 border-t border-white/10" aria-label="Community Comments">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <h2 className="text-lg font-black text-white tracking-tight uppercase">
              Community Live Comments
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600/20 text-blue-400 border border-blue-500/30 font-mono">
              {comments.length}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Debate this post live with other gamers. Comments sync with TheGamerX forums.
          </p>
        </div>

        <Link
          href={`/forum/${threadSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
        >
          <span>Open full {category} discussion</span>
          <span>&rarr;</span>
        </Link>
      </div>

      {/* Comment Input Card */}
      <div className="rounded-2xl bg-[#0e1320] border border-blue-500/30 p-5 shadow-xl mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center font-bold text-white text-[10px]">
                {userDisplayName.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs text-slate-300">
                Commenting as{" "}
                <strong className="text-white font-bold">{userDisplayName}</strong>
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <span className="text-xs text-slate-400">
                Commenting as Guest.
              </span>
              {!isSessionPending && (
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(`/stories/${postSlug}`)}`}
                  className="text-xs font-bold text-blue-400 hover:text-blue-300 underline underline-offset-2"
                >
                  Sign in &rarr;
                </Link>
              )}
            </div>
          )}
        </div>

        {successNotice && (
          <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold">
            ✓ Comment posted!
          </div>
        )}
        {authNotice && (
          <div className="mb-3 p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>You need to log in to post a comment.</span>
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(`/stories/${postSlug}`)}`}
              className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
            >
              Sign in &rarr;
            </Link>
          </div>
        )}
        {errorMsg && (
          <div className="mb-3 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handlePostComment} className="space-y-3">
          <div>
            <textarea
              required
              rows={3}
              value={commentText}
              onChange={(e) => {
                setCommentText(e.target.value);
                if (authNotice) setAuthNotice(false);
              }}
              placeholder="What are your thoughts on this story? Share your reaction..."
              className="w-full p-3 bg-[#080b11] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 leading-relaxed font-sans"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Spam and flame wars are moderated by staff.
            </span>
            <button
              type="submit"
              disabled={isSubmitting || isSessionPending}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs tracking-wide shadow-md shadow-blue-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>
      </div>

      {/* Comments Feed List */}
      <div className="space-y-3">
        {comments.map((comment) => (
          <div
            key={comment.id}
            className="rounded-xl bg-[#0e1320] border border-white/5 p-4 hover:border-white/15 transition-all"
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center font-bold text-xs text-white">
                  {comment.author.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{comment.author.name}</span>
                    {comment.author.badge && (
                      <span
                        className="px-1.5 py-0.2 rounded text-[8px] font-bold text-white"
                        style={{ backgroundColor: comment.author.badgeColor || "#2563eb" }}
                      >
                        {comment.author.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500">{comment.createdAt}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs text-slate-400 font-mono">
                <span>▲</span>
                <span>{comment.upvotes}</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed pl-9 whitespace-pre-wrap">
              {comment.content}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default LiveCommentsSection;

