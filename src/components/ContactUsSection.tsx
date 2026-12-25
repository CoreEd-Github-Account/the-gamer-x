"use client";

import React, { useState } from "react";
import Link from "next/link";

const CATEGORIES = [
  "Features & Essays",
  "Breaking News",
  "Game Reviews",
  "Hardware & Tech",
  "Industry Analysis",
  "Guides & Builds",
];

export default function ContactUsSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [pitch, setPitch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (pitch.trim().length < 40) {
      setErrorMsg("Please write at least 40 characters for your pitch.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/write-for-us", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          title: title.trim(),
          portfolioUrl: portfolioUrl.trim() || undefined,
          pitch: pitch.trim(),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.message || "Failed to submit. Please try again.");
        return;
      }

      setSubmitted(true);
      setName("");
      setEmail("");
      setTitle("");
      setPortfolioUrl("");
      setPitch("");
      setCategory(CATEGORIES[0]);
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="contact"
      className="py-14 sm:py-16 bg-[#080b11] border-t border-white/[0.06]"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Header */}
        <div className="text-center mb-8">
          <span className="inline-block text-sm sm:text-base font-black uppercase tracking-widest text-blue-400 mb-2">
            Contact Us
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
            Submit Your Blog
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Pitch a story, review, or guide — full author credit on published posts.
          </p>
        </div>

        {/* Sleek Minimal Form Card */}
        <div className="rounded-2xl bg-[#0c111b] border border-white/[0.08] p-5 sm:p-7 shadow-xl shadow-black/30">
          {submitted ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center mx-auto text-lg font-black">
                ✓
              </div>
              <h3 className="text-base font-bold text-white">Submission Received</h3>
              <p className="text-xs text-slate-400">
                We&apos;ll review your pitch and reply by email.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Submit Another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name *"
                  aria-label="Your name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address *"
                  aria-label="Email address"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Category"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-blue-500/70 transition"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Portfolio link (optional)"
                  aria-label="Portfolio link"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
                />
              </div>

              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Blog title *"
                aria-label="Blog title"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 transition"
              />

              <div>
                <textarea
                  required
                  rows={4}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  placeholder="Write your blog summary or draft *"
                  aria-label="Blog summary or draft"
                  className="w-full p-3.5 rounded-xl bg-[#080b11] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 leading-relaxed transition"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <Link href="/write-for-us" className="hover:text-blue-400 transition-colors">
                    Guidelines &rarr;
                  </Link>
                  <span
                    className={`font-mono ${
                      pitch.trim().length >= 40 ? "text-emerald-400" : "text-slate-500"
                    }`}
                  >
                    {pitch.trim().length}/40
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-blue-600/25 transition cursor-pointer"
              >
                {isSubmitting ? "Submitting..." : "Submit Blog →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
