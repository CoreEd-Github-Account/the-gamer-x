import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import { ensureForumThreadForSlug } from "../../../lib/forum";
import { getTopicsForGame } from "../../../lib/forumDiscussions";
import ThreadDetailClient from "./ThreadDetailClient";

export const dynamic = "force-dynamic";

interface ForumThreadPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ForumThreadPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { thread } = await ensureForumThreadForSlug(slug);

  if (!thread) {
    return {
      title: "Discussion Not Found | TheGamerX Forum",
    };
  }

  return {
    title: `${thread.title} | TheGamerX Forum`,
    description: `Join the community discussion on ${thread.title}.`,
  };
}

export default async function ForumThreadPage({
  params,
}: ForumThreadPageProps) {
  const { slug } = await params;
  const [{ thread, sourcePost }, initialTopics] = await Promise.all([
    ensureForumThreadForSlug(slug),
    getTopicsForGame(slug),
  ]);

  if (!thread) {
    return (
      <div className="min-h-screen flex flex-col bg-[#080b11] text-[#f8fafc]">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <div className="max-w-md w-full rounded-2xl bg-[#0e131f] border border-white/10 p-8 text-center shadow-xl">
            <div className="w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto mb-4 font-black text-lg">
              ?
            </div>
            <h1 className="text-xl font-black text-white mb-2">
              Discussion not found
            </h1>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              We couldn&apos;t find a forum thread or matching article for this link.
            </p>
            <Link
              href="/forum"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
            >
              &larr; Back to Forum
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <ThreadDetailClient
      initialThread={thread}
      initialTopics={initialTopics}
      sourcePost={sourcePost}
    />
  );
}
