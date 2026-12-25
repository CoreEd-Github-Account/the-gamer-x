"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "../lib/authClient";

interface StoryReactionBarProps {
  slug: string;
  title: string;
  initialLikes?: number;
  initialDislikes?: number;
}

export default function StoryReactionBar({
  slug,
  title,
  initialLikes = 0,
  initialDislikes = 0,
}: StoryReactionBarProps) {
  const { data: session, isPending: isSessionPending } = useSession();
  const [likes, setLikes] = useState<number>(initialLikes);
  const [dislikes, setDislikes] = useState<number>(initialDislikes);
  const [userVote, setUserVote] = useState<"like" | "dislike" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authNotice, setAuthNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/stories/${encodeURIComponent(slug)}/reaction`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setLikes(Number(data.likes || 0));
        setDislikes(Number(data.dislikes || 0));
        setUserVote(data.userVote === "like" || data.userVote === "dislike" ? data.userVote : null);
      })
      .catch(() => {
        // Keep initial SSR counts
      });
    return () => {
      active = false;
    };
  }, [slug, session?.user?.id]);

  async function handleReaction(action: "like" | "dislike") {
    if (isSessionPending || isSubmitting) return;

    if (!session?.user) {
      setAuthNotice(true);
      setErrorMsg(null);
      return;
    }

    setAuthNotice(false);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(slug)}/reaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (res.status === 401) {
        setAuthNotice(true);
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setErrorMsg(data?.error || "Could not update reaction.");
        return;
      }

      setLikes(Number(data.likes || 0));
      setDislikes(Number(data.dislikes || 0));
      setUserVote(data.userVote === "like" || data.userVote === "dislike" ? data.userVote : null);
    } catch {
      setErrorMsg("Network error while saving your vote.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {/* Big Like & Dislike Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleReaction("like")}
            disabled={isSubmitting}
            aria-label={`Like story (${likes})`}
            aria-pressed={userVote === "like"}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-all cursor-pointer disabled:opacity-60 ${
              userVote === "like"
                ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300 shadow-sm shadow-emerald-500/20"
                : "bg-white/5 border-white/10 text-slate-200 hover:bg-emerald-500/10 hover:border-emerald-500/40 hover:text-emerald-300"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill={userVote === "like" ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"
              />
            </svg>
            <span className="tabular-nums">{likes}</span>
          </button>

          <button
            type="button"
            onClick={() => handleReaction("dislike")}
            disabled={isSubmitting}
            aria-label={`Dislike story (${dislikes})`}
            aria-pressed={userVote === "dislike"}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-all cursor-pointer disabled:opacity-60 ${
              userVote === "dislike"
                ? "bg-rose-500/20 border-rose-400/50 text-rose-300 shadow-sm shadow-rose-500/20"
                : "bg-white/5 border-white/10 text-slate-200 hover:bg-rose-500/10 hover:border-rose-500/40 hover:text-rose-300"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill={userVote === "dislike" ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17"
              />
            </svg>
            <span className="tabular-nums">{dislikes}</span>
          </button>
        </div>

        {/* Share Heading & Social Icons */}
        <div className="flex items-center gap-2 pl-3 border-l border-white/10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Share
          </span>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on X"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a
            href={`https://reddit.com/submit?title=${encodeURIComponent(title)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on Reddit"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-orange-400 flex items-center justify-center transition"
          >
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.703zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-4.723 4.194a.344.344 0 0 0-.244.1c-.134.134-.134.35 0 .484.81.81 2.215 1.096 3.217 1.096 1.003 0 2.408-.286 3.218-1.096a.343.343 0 0 0 0-.484.343.343 0 0 0-.484 0c-.63.63-1.802.89-2.734.89-.932 0-2.104-.26-2.734-.89a.344.344 0 0 0-.239-.1z" />
            </svg>
          </a>
        </div>
      </div>

      {authNotice && (
        <p className="text-xs text-amber-300 flex items-center gap-2">
          <span>Please log in to like or dislike this story.</span>
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/stories/${slug}`)}`}
            className="text-blue-400 hover:text-blue-300 font-semibold underline underline-offset-2"
          >
            Sign in
          </Link>
        </p>
      )}
      {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
    </div>
  );
}
