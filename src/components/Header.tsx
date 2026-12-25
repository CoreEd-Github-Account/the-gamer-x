"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_INFO, NAV_LINKS } from "../data/landingData";
import { useSession, signOut } from "@/lib/authClient";

export interface HeaderProps {
  logoUrl?: string;
}

export const Header: React.FC<HeaderProps> = ({ logoUrl }) => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const currentUser = session?.user;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("latest-stories");
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const activeLogo = logoUrl || SITE_INFO.logoUrl || "/logo.png";

  useEffect(() => {
    const handleScroll = () => {
      const sections = ["latest-stories", "trending", "analysis", "hardware"];
      const scrollY = window.scrollY + 140;
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el && el.offsetTop <= scrollY) {
          setActiveSection(sections[i]);
          return;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const hash = href.includes("#") ? href.substring(href.indexOf("#") + 1) : "";
    if (hash) {
      const targetElement =
        document.getElementById(hash) ||
        (hash === "latest-stories" ? document.getElementById("news") : null) ||
        (hash === "news" ? document.getElementById("latest-stories") : null) ||
        (hash === "trending" ? document.getElementById("trending-games") : null) ||
        (hash === "analysis" ? document.getElementById("industry-analysis") : null);

      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.pushState(null, "", `#${hash}`);
        setActiveSection(hash);
        setMobileMenuOpen(false);
        return;
      }
    }
    setMobileMenuOpen(false);
  };

  const isLinkActive = (href: string, defaultActive?: boolean): boolean => {
    if (pathname?.startsWith("/forum") && href === "/forum") {
      return true;
    }
    if (pathname?.startsWith("/write-for-us") && href === "/write-for-us") {
      return true;
    }
    if (
      (pathname?.startsWith("/stories") || pathname?.startsWith("/news")) &&
      (href.includes("latest-stories") || href.includes("stories") || href.includes("news"))
    ) {
      return true;
    }
    if (
      pathname?.startsWith("/games") &&
      (href.includes("trending") || href.includes("games"))
    ) {
      return true;
    }
    if (
      pathname?.startsWith("/analysis") &&
      href.includes("analysis")
    ) {
      return true;
    }
    if (
      pathname?.startsWith("/hardware") &&
      href.includes("hardware")
    ) {
      return true;
    }
    if (pathname !== "/" && href !== pathname) {
      return false;
    }
    if (href.includes(activeSection)) return true;
    if (
      activeSection === "latest-stories" &&
      (href.includes("news") || href.includes("latest-stories") || href === "/stories")
    ) {
      return true;
    }
    if (!href.includes("#") && defaultActive) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#080b11]/90 backdrop-blur-md transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-18">
          {/* Brand Logo & Wordmark */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg overflow-hidden border border-blue-500/30 group-hover:border-blue-400/60 shadow-md shadow-blue-500/20 group-hover:shadow-blue-500/40 bg-[#080b11] transition-all">
              {!logoError && activeLogo ? (
                <Image
                  src={activeLogo}
                  alt={`${SITE_INFO.name} logo`}
                  width={40}
                  height={40}
                  priority
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-blue-700 font-black text-white text-base">
                  {SITE_INFO.logoLetter}
                </div>
              )}
            </div>
            <div className="flex items-center">
              <Image
                src="/images/thegamerx-wordmark.png"
                alt={SITE_INFO.name}
                width={160}
                height={24}
                priority
                className="h-5 sm:h-6 md:h-6.5 w-auto object-contain group-hover:brightness-110 transition-all drop-shadow-[0_0_8px_rgba(1,71,252,0.35)]"
              />
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 lg:gap-8" aria-label="Main Navigation">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.href, link.isActive);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative py-2 text-xs lg:text-[13px] font-bold tracking-wider transition-colors duration-150 cursor-pointer ${
                    active
                      ? "text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-500 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.8)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons: Account & Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Account Button (Better Auth — optional, never blocks home page) */}
            <div className="relative">
              {currentUser ? (
                <div>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 py-1 px-2.5 rounded-full bg-slate-900 border border-blue-500/40 hover:border-blue-400 text-xs transition-all cursor-pointer group shadow-sm shadow-blue-500/10"
                  >
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center font-bold text-[10px] text-white">
                      {(currentUser.name || currentUser.email || "U").charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold text-white max-w-[110px] truncate hidden sm:inline">
                      {currentUser.name || currentUser.email}
                    </span>
                    <svg className="w-3 h-3 text-slate-400 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* User Dropdown Menu */}
                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#0e1320] border border-white/10 shadow-2xl py-2 z-50 animate-in fade-in duration-150">
                      <div className="px-3 py-2 border-b border-white/10">
                        <p className="text-xs font-bold text-white truncate">{currentUser.name || "Member"}</p>
                        <p className="text-[10px] text-slate-400 truncate">{currentUser.email}</p>
                      </div>
                      <Link
                        href="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Profile Settings</span>
                      </Link>
                      <div className="border-t border-white/10 my-1" />
                      <button
                        onClick={async () => {
                          setUserDropdownOpen(false);
                          await signOut();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer text-left"
                      >
                        <span>🚪</span>
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white border border-white/10 text-xs font-bold transition-all"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    className="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm shadow-blue-600/30"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>

            {/* Hamburger Button (Mobile) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0b0f19] px-4 pt-3 pb-5 space-y-1 shadow-2xl animate-in slide-in-from-top duration-200">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link.href, link.isActive);
            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-bold tracking-wider cursor-pointer ${
                  active
                    ? "bg-blue-500/10 text-blue-400 border-l-2 border-blue-500"
                    : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
                }`}
              >
                <span>{link.label}</span>
                {active && (
                  <span className="text-xs text-blue-400 font-mono">Active</span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};

export default Header;
