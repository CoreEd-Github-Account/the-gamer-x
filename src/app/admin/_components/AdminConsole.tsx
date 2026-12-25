"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { marked } from "marked";
import { Story, TrendingGame, IndustryArticle, HardwareItem, PitchSubmission } from "@/types";
import type { CategoryItem, CategorySection } from "@/lib/categories";
import type { ImageKitFile } from "@/lib/imagekit";

export type AdminSection = "stories" | "games" | "analysis" | "hardware" | "pitches" | "media";

export default function AdminConsole({
  initialSection = "stories",
  initialSubView = "items",
}: {
  initialSection?: AdminSection;
  initialSubView?: "items" | "categories";
}) {
  const router = useRouter();

  // Authentication state
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  // Active console section & sub-view
  const [activeSection, setActiveSection] = useState<AdminSection>(initialSection);
  const [activeSubView, setActiveSubView] = useState<"items" | "categories">(initialSubView);

  const navigateToSection = (section: AdminSection, subView: "items" | "categories" = "items") => {
    setActiveSection(section);
    setActiveSubView(subView);
    setIsMobileSidebarOpen(false);
    if (subView === "categories" && section !== "pitches" && section !== "media") {
      router.push(`/admin/${section}/categories`);
    } else {
      router.push(`/admin/${section}`);
    }
  };

  // Adjustable & Collapsible Sidebar state
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Resize drag handling (clamped between 200px and 480px)
  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (isResizing) {
        const newWidth = Math.min(Math.max(e.clientX, 200), 480);
        setSidebarWidth(newWidth);
      }
    },
    [isResizing]
  );

  useEffect(() => {
    if (isResizing) {
      window.addEventListener("mousemove", resize);
      window.addEventListener("mouseup", stopResizing);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    } else {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, resize, stopResizing]);

  // Login form state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Notification feedback
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // -----------------------------------------------------------------
  // 1. Stories & Articles (List & Modal) state
  // -----------------------------------------------------------------
  const [stories, setStories] = useState<Story[]>([]);
  const [isLoadingStories, setIsLoadingStories] = useState(false);
  const [isSavingStories, setIsSavingStories] = useState(false);

  // Stories Modal & Filtering state
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [modalStory, setModalStory] = useState<Story | null>(null);
  const [modalStoryIdx, setModalStoryIdx] = useState<number | null>(null); // null = new story
  const [modalMarkdownTab, setModalMarkdownTab] = useState<"write" | "preview">("write");
  const [isHeroNumberDropdownOpen, setIsHeroNumberDropdownOpen] = useState(false);
  const [storySearchQuery, setStorySearchQuery] = useState("");
  const [storySearchColumn, setStorySearchColumn] = useState<"all" | "title" | "category" | "slug">("all");
  const [storyFilter, setStoryFilter] = useState<"all" | "active" | "inactive" | "hero" | "lead">("all");
  const [storyPage, setStoryPage] = useState(1);
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuKey) return;
    const handleClose = () => setOpenMenuKey(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenuKey(null);
    };
    window.addEventListener("click", handleClose);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("click", handleClose);
      window.removeEventListener("keydown", handleKey);
    };
  }, [openMenuKey]);

  // -----------------------------------------------------------------
  // 2. Trending Games (List & Modal) state
  // -----------------------------------------------------------------
  const [games, setGames] = useState<TrendingGame[]>([]);
  const [isLoadingGames, setIsLoadingGames] = useState(false);
  const [isSavingGames, setIsSavingGames] = useState(false);

  // Games Modal & Filtering state
  const [isGameModalOpen, setIsGameModalOpen] = useState(false);
  const [modalGame, setModalGame] = useState<TrendingGame | null>(null);
  const [modalGameIdx, setModalGameIdx] = useState<number | null>(null); // null = new game
  const [modalGameMarkdownTab, setModalGameMarkdownTab] = useState<"write" | "preview">("write");
  const [gameSearchQuery, setGameSearchQuery] = useState("");
  const [gameSearchColumn, setGameSearchColumn] = useState<"all" | "title" | "category" | "slug">("all");
  const [gameFilter, setGameFilter] = useState<"all" | "active" | "inactive" | "featured" | "standard">("all");
  const [gamePage, setGamePage] = useState(1);

  const modalGameFileInputRef = useRef<HTMLInputElement>(null);

  // -----------------------------------------------------------------
  // 3. Deep Industry Analysis (List & Modal) state
  // -----------------------------------------------------------------
  const [articles, setArticles] = useState<IndustryArticle[]>([]);
  const [isLoadingArticles, setIsLoadingArticles] = useState(false);
  const [isSavingArticles, setIsSavingArticles] = useState(false);

  // Analysis Modal & Filtering state
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [modalArticle, setModalArticle] = useState<IndustryArticle | null>(null);
  const [modalArticleIdx, setModalArticleIdx] = useState<number | null>(null); // null = new article
  const [modalArticleMarkdownTab, setModalArticleMarkdownTab] = useState<"write" | "preview">("write");
  const [articleSearchQuery, setArticleSearchQuery] = useState("");
  const [articleSearchColumn, setArticleSearchColumn] = useState<"all" | "title" | "category" | "slug">("all");
  const [articleFilter, setArticleFilter] = useState<string>("all");
  const [articlePage, setArticlePage] = useState(1);

  const modalArticleFileInputRef = useRef<HTMLInputElement>(null);

  // -----------------------------------------------------------------
  // 4. Hardware & Tech State
  // -----------------------------------------------------------------
  const [hardware, setHardware] = useState<HardwareItem[]>([]);
  const [isLoadingHardware, setIsLoadingHardware] = useState(false);
  const [isSavingHardware, setIsSavingHardware] = useState(false);

  // Hardware Modal & Filtering state
  const [isHardwareModalOpen, setIsHardwareModalOpen] = useState(false);
  const [modalHardware, setModalHardware] = useState<HardwareItem | null>(null);
  const [modalHardwareIdx, setModalHardwareIdx] = useState<number | null>(null); // null = new item
  const [modalHardwareMarkdownTab, setModalHardwareMarkdownTab] = useState<"write" | "preview">("write");
  const [hardwareSearchQuery, setHardwareSearchQuery] = useState("");
  const [hardwareSearchColumn, setHardwareSearchColumn] = useState<"all" | "title" | "category" | "specs">("all");
  const [hardwareFilter, setHardwareFilter] = useState<string>("all");
  const [hardwarePage, setHardwarePage] = useState(1);

  const modalHardwareFileInputRef = useRef<HTMLInputElement>(null);

  // -----------------------------------------------------------------
  // 5. Writer Pitches & Submissions State
  // -----------------------------------------------------------------
  const [pitches, setPitches] = useState<PitchSubmission[]>([]);
  const [isLoadingPitches, setIsLoadingPitches] = useState(false);
  const [isSavingPitches, setIsSavingPitches] = useState(false);
  const [pitchFilter, setPitchFilter] = useState<string>("all");
  const [pitchSearchQuery, setPitchSearchQuery] = useState("");
  const [pitchSearchColumn, setPitchSearchColumn] = useState<"all" | "title" | "writer" | "category">("all");
  const [pitchPage, setPitchPage] = useState(1);
  const [selectedPitch, setSelectedPitch] = useState<PitchSubmission | null>(null);

  // -----------------------------------------------------------------
  // 6. Per-Section Categories State
  // -----------------------------------------------------------------
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSavingCategories, setIsSavingCategories] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [categoryPage, setCategoryPage] = useState(1);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState<CategoryItem | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  // -----------------------------------------------------------------
  // 7. ImageKit Media Library State
  // -----------------------------------------------------------------
  const [mediaFiles, setMediaFiles] = useState<ImageKitFile[]>([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<string>("all");
  const [mediaSearchQuery, setMediaSearchQuery] = useState("");
  const [mediaPage, setMediaPage] = useState(1);
  const [editingMediaFile, setEditingMediaFile] = useState<ImageKitFile | null>(null);
  const [editingMediaTags, setEditingMediaTags] = useState("");
  const mediaUploadInputRef = useRef<HTMLInputElement>(null);

  // Reusable ImageKit Media Picker Modal (used by all article/item modals)
  const [mediaPickerTarget, setMediaPickerTarget] = useState<{
    label: string;
    onSelect: (url: string) => void;
  } | null>(null);
  const [mediaPickerSearch, setMediaPickerSearch] = useState("");

  // Shared file upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Check auth session on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/admin/me");
        const data = await res.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
          setCurrentUser(data.user?.username || "Admin");
          loadStories();
          loadGames();
          loadArticles();
          loadHardware();
          loadPitches();
          loadCategories();
          loadMedia();
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        setIsAuthenticated(false);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkAuth();
  }, []);

  // Fetch categories
  async function loadCategories() {
    setIsLoadingCategories(true);
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
    } catch {
      // silently fallback
    } finally {
      setIsLoadingCategories(false);
    }
  }

  async function saveCategoriesToServer(nextCategories: CategoryItem[], successText: string) {
    setIsSavingCategories(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: nextCategories }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCategories(data.categories || nextCategories);
        setSaveMessage({ type: "success", text: successText });
        return true;
      }
      setSaveMessage({ type: "error", text: data.message || "Failed to save categories." });
      return false;
    } catch {
      setSaveMessage({ type: "error", text: "Failed to save categories." });
      return false;
    } finally {
      setIsSavingCategories(false);
    }
  }

  function getSectionCategories(section: CategorySection): CategoryItem[] {
    return categories.filter((c) => c.section === section);
  }

  function slugifyCategoryName(val: string): string {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function toDateInputValue(dateStr?: string): string {
    if (!dateStr) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return dateStr.trim();
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    return "";
  }

  function formatFromDateInput(isoDate: string): string {
    if (!isoDate) return "";
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function getReadTimeMinutes(readTime?: string): number {
    const match = (readTime || "").match(/\d+/);
    const num = match ? parseInt(match[0], 10) : 3;
    return Number.isNaN(num) || num < 1 ? 1 : num;
  }

  function openAddCategoryModal(section: CategorySection) {
    setEditingCategoryId(null);
    setModalCategory({
      id: `${section}-${Date.now()}`,
      name: "",
      slug: "",
      section,
      description: "",
      createdAt: new Date().toISOString(),
    });
    setIsCategoryModalOpen(true);
  }

  function openEditCategoryModal(cat: CategoryItem) {
    setEditingCategoryId(cat.id);
    setModalCategory({ ...cat });
    setIsCategoryModalOpen(true);
  }

  async function handleSaveCategoryModal(e: React.FormEvent) {
    e.preventDefault();
    if (!modalCategory) return;
    const trimmedName = modalCategory.name.trim();
    if (!trimmedName) {
      alert("Category name is required.");
      return;
    }
    const slug = modalCategory.slug.trim() || slugifyCategoryName(trimmedName);
    const duplicate = categories.some(
      (c) =>
        c.section === modalCategory.section &&
        c.id !== editingCategoryId &&
        c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      alert(`Category "${trimmedName}" already exists in this section.`);
      return;
    }

    const updatedItem: CategoryItem = {
      ...modalCategory,
      name: trimmedName,
      slug,
    };

    const next = editingCategoryId
      ? categories.map((c) => (c.id === editingCategoryId ? updatedItem : c))
      : [...categories, updatedItem];

    const ok = await saveCategoriesToServer(
      next,
      editingCategoryId ? `Category "${trimmedName}" updated.` : `Category "${trimmedName}" created.`
    );
    if (ok) {
      setIsCategoryModalOpen(false);
      setModalCategory(null);
      setEditingCategoryId(null);
    }
  }

  async function handleDeleteCategory(cat: CategoryItem) {
    if (!window.confirm(`Delete category "${cat.name}"? Existing items keeping this label will not be deleted.`)) {
      return;
    }
    const next = categories.filter((c) => c.id !== cat.id);
    await saveCategoriesToServer(next, `Category "${cat.name}" deleted.`);
  }

  // Fetch ImageKit media files (all folders)
  async function loadMedia() {
    setIsLoadingMedia(true);
    try {
      const res = await fetch("/api/media");
      const data = await res.json();
      if (data.success && Array.isArray(data.files)) {
        setMediaFiles(data.files);
      }
    } catch {
      // silently fallback
    } finally {
      setIsLoadingMedia(false);
    }
  }

  function openMediaPicker(label: string, onSelect: (url: string) => void) {
    setMediaPickerSearch("");
    setMediaPickerTarget({ label, onSelect });
    if (mediaFiles.length === 0) {
      loadMedia();
    }
  }

  async function handleMediaLibraryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMedia(true);
    setSaveMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", mediaFilter !== "all" ? `/thegamerx/${mediaFilter}` : "/thegamerx/uploads");
      const res = await fetch("/api/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.success && data.file) {
        setMediaFiles((prev) => [data.file, ...prev]);
        setSaveMessage({ type: "success", text: `Uploaded "${data.file.name}" to ImageKit.io.` });
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to upload to ImageKit." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to upload to ImageKit." });
    } finally {
      setIsUploadingMedia(false);
      e.target.value = "";
    }
  }

  async function handleSaveMediaTags(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMediaFile) return;
    const tags = editingMediaTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: editingMediaFile.fileId, tags }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.file) {
        setMediaFiles((prev) =>
          prev.map((f) => (f.fileId === editingMediaFile.fileId ? data.file : f))
        );
        setSaveMessage({ type: "success", text: `Updated tags for "${editingMediaFile.name}".` });
        setEditingMediaFile(null);
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to update tags." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update tags." });
    }
  }

  async function handleDeleteMediaFile(file: ImageKitFile) {
    if (!window.confirm(`Delete "${file.name}" from ImageKit.io?`)) return;
    try {
      const res = await fetch(`/api/media?fileId=${encodeURIComponent(file.fileId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMediaFiles((prev) => prev.filter((f) => f.fileId !== file.fileId));
        setSaveMessage({ type: "success", text: `Deleted "${file.name}" from ImageKit.io.` });
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to delete file." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to delete file." });
    }
  }

  // Fetch stories
  async function loadStories() {
    setIsLoadingStories(true);
    try {
      const res = await fetch("/api/stories");
      const data = await res.json();
      if (data.success && Array.isArray(data.stories)) {
        setStories(data.stories);
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to load stories from server." });
    } finally {
      setIsLoadingStories(false);
    }
  }

  // Fetch trending games
  async function loadGames() {
    setIsLoadingGames(true);
    try {
      const res = await fetch("/api/games");
      const data = await res.json();
      if (data.success && Array.isArray(data.games)) {
        setGames(data.games);
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to load trending games from server." });
    } finally {
      setIsLoadingGames(false);
    }
  }

  // Fetch industry analysis articles
  async function loadArticles() {
    setIsLoadingArticles(true);
    try {
      const res = await fetch("/api/analysis");
      const data = await res.json();
      if (data.success && Array.isArray(data.articles)) {
        setArticles(data.articles);
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to load industry analysis from server." });
    } finally {
      setIsLoadingArticles(false);
    }
  }

  // Fetch hardware items
  async function loadHardware() {
    setIsLoadingHardware(true);
    try {
      const res = await fetch("/api/hardware");
      const data = await res.json();
      if (data.success && Array.isArray(data.hardware)) {
        setHardware(data.hardware);
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to load hardware items from server." });
    } finally {
      setIsLoadingHardware(false);
    }
  }

  // Fetch writer pitches
  async function loadPitches() {
    setIsLoadingPitches(true);
    try {
      const res = await fetch("/api/write-for-us");
      const data = await res.json();
      if (data.success && Array.isArray(data.submissions)) {
        setPitches(data.submissions);
      }
    } catch {
      // silently fallback
    } finally {
      setIsLoadingPitches(false);
    }
  }

  async function handleUpdatePitchStatus(id: string, newStatus: PitchSubmission["status"]) {
    const updated = pitches.map((p) => (p.id === id ? { ...p, status: newStatus } : p));
    setPitches(updated);
    setIsSavingPitches(true);
    try {
      const res = await fetch("/api/write-for-us", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissions: updated }),
      });
      if (res.ok) {
        setSaveMessage({
          type: "success",
          text: `Pitch status updated to "${newStatus.replace("_", " ")}".`,
        });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update pitch status." });
    } finally {
      setIsSavingPitches(false);
    }
  }

  async function handleDeletePitch(id: string) {
    if (!window.confirm("Are you sure you want to delete this pitch submission?")) return;
    const updated = pitches.filter((p) => p.id !== id);
    setPitches(updated);
    setIsSavingPitches(true);
    try {
      const res = await fetch("/api/write-for-us", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissions: updated }),
      });
      if (res.ok) {
        setSaveMessage({ type: "success", text: "Pitch removed successfully." });
        if (selectedPitch?.id === id) {
          setSelectedPitch(null);
        }
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to delete pitch." });
    } finally {
      setIsSavingPitches(false);
    }
  }

  // Handle Login submission
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setCurrentUser(data.user?.username || loginUsername);
        loadStories();
        loadGames();
        loadArticles();
        loadHardware();
        loadPitches();
      } else {
        setLoginError(data.message || "Invalid username or password");
      }
    } catch {
      setLoginError("Connection failed. Please check server status.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  // Handle Logout
  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      setIsAuthenticated(false);
      setCurrentUser(null);
      setLoginPassword("");
    }
  }

  // -----------------------------------------------------------------
  // 1. Stories reordering & save
  // -----------------------------------------------------------------
  function handleMoveStory(fromIdx: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? fromIdx - 1 : fromIdx + 1;
    if (targetIdx < 0 || targetIdx >= stories.length) return;

    const copy = [...stories];
    const temp = copy[fromIdx];
    copy[fromIdx] = copy[targetIdx];
    copy[targetIdx] = temp;

    setStories(copy);
  }

  async function handleSaveStories() {
    setIsSavingStories(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/stories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stories }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: "All stories and hero placements saved successfully." });
        if (data.stories) {
          setStories(data.stories);
        }
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save stories." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error saving stories. Please verify server connection." });
    } finally {
      setIsSavingStories(false);
    }
  }

  // -----------------------------------------------------------------
  // Stories Modal & List Management methods
  // -----------------------------------------------------------------
  function openAddStoryModal() {
    const newSlug = `story-${Date.now()}`;
    const todayFormatted = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const newStory: Story = {
      id: newSlug,
      slug: newSlug,
      title: "",
      category: getSectionCategories("stories")[0]?.name || "News",
      date: todayFormatted,
      readTime: "3 min read",
      imageUrl: "/images/stories/witcher-4.jpg",
      description: "",
      isMain: stories.length === 0,
      isActive: true,
      isHero: false,
      href: `/stories/${newSlug}`,
      heroNumber: String(stories.filter((s) => s.isHero).length + 1).padStart(2, "0"),
      heroBadge: "Featured story",
      heroCtaText: "Read full story",
      heroImageUrl: "/images/stories/witcher-4.jpg",
      heroDescription: "",
      content: `<h2>Story Overview</h2>\n<p>Write your complete article in HTML here.</p>\n\n<h3>Key Highlights</h3>\n<ul>\n  <li>Major gameplay and feature reveals.</li>\n  <li>Technical details, platform availability, and release schedules.</li>\n</ul>\n\n<blockquote>\n  <p>"Exclusive quote or insight from the development leads."</p>\n</blockquote>\n\n<p>Stay tuned to <strong>TheGamerX</strong> for continuing coverage!</p>`,
    };
    setModalStory(newStory);
    setModalStoryIdx(null);
    setModalMarkdownTab("write");
    setIsStoryModalOpen(true);
  }

  function openEditStoryModal(idx: number) {
    const target = stories[idx];
    if (!target) return;
    setModalStory({ ...target });
    setModalStoryIdx(idx);
    setModalMarkdownTab("write");
    setIsStoryModalOpen(true);
  }

  function getNextAvailableHeroNumber(excludeIdx: number | null): string {
    const taken = new Set(
      stories
        .filter((s, i) => i !== excludeIdx && s.isHero)
        .map((s) => String(parseInt(s.heroNumber || "", 10)).padStart(2, "0"))
    );
    for (let n = 1; n <= 10; n++) {
      const num = String(n).padStart(2, "0");
      if (!taken.has(num)) return num;
    }
    return "01";
  }

  function closeStoryModal() {
    setIsStoryModalOpen(false);
    setIsHeroNumberDropdownOpen(false);
    setModalStory(null);
    setModalStoryIdx(null);
  }

  function updateModalStory<K extends keyof Story>(field: K, value: Story[K]) {
    setModalStory((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [field]: value,
      };
    });
  }

  function handleModalSlugChange(rawSlug: string) {
    const sanitized = rawSlug.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setModalStory((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slug: sanitized,
        href: `/stories/${sanitized}`,
      };
    });
  }

  function toggleModalHero() {
    if (!modalStory) return;
    const nextIsHero = !modalStory.isHero;
    const heroStoriesCount = stories.filter((s, i) => i !== modalStoryIdx && s.isHero).length;
    if (nextIsHero && heroStoriesCount >= 10) {
      setSaveMessage({
        type: "error",
        text: "Hero Carousel is limited to 10 stories. Remove one before adding another.",
      });
      return;
    }
    const availableHeroNum = getNextAvailableHeroNumber(modalStoryIdx);
    setModalStory((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        isHero: nextIsHero,
        heroNumber: nextIsHero ? prev.heroNumber || availableHeroNum : prev.heroNumber,
        heroBadge: nextIsHero ? (prev.heroBadge || "Featured story") : prev.heroBadge,
        heroCtaText: nextIsHero ? (prev.heroCtaText || "Read full story") : prev.heroCtaText,
        heroImageUrl: nextIsHero ? (prev.heroImageUrl || prev.imageUrl || "/images/hero/gta6-trailer.jpg") : prev.heroImageUrl,
        heroDescription: nextIsHero ? (prev.heroDescription || prev.description || "") : prev.heroDescription,
      };
    });
  }

  function insertModalMarkdown(prefix: string, suffix: string = "") {
    const textarea = document.getElementById("modal-story-markdown-editor") as HTMLTextAreaElement | null;
    if (!textarea || !modalStory) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || "text";
    const replacement = `${prefix}${selected}${suffix}`;

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateModalStory("content", newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  }

  async function handleSaveModalStory() {
    if (!modalStory) return;
    if (!modalStory.title.trim()) {
      alert("Please provide a story headline / title.");
      return;
    }

    const cleanSlug = modalStory.slug?.trim() || `story-${Date.now()}`;
    const finalizedStory: Story = {
      ...modalStory,
      title: modalStory.title.trim(),
      slug: cleanSlug,
      href: `/stories/${cleanSlug}`,
      id: modalStory.id || cleanSlug,
    };

    let updatedStories: Story[];
    if (modalStoryIdx === null) {
      updatedStories = [finalizedStory, ...stories];
    } else {
      updatedStories = stories.map((s, idx) => (idx === modalStoryIdx ? finalizedStory : s));
    }

    setStories(updatedStories);
    setIsSavingStories(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/stories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stories: updatedStories }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: `"${finalizedStory.title}" saved successfully.` });
        if (data.stories) {
          setStories(data.stories);
        }
        closeStoryModal();
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save story." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error connecting to server. Please try again." });
    } finally {
      setIsSavingStories(false);
    }
  }

  async function handleDeleteStoryWithConfirm(idx: number) {
    const target = stories[idx];
    if (!target) return;
    if (stories.length <= 1) {
      alert("At least one story is required in the catalog.");
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete "${target.title}"?`);
    if (!confirmed) return;

    const updated = stories.filter((_, i) => i !== idx);
    if (!updated.some((s) => s.isMain)) {
      updated[0].isMain = true;
    }
    setStories(updated);

    try {
      const res = await fetch("/api/stories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stories: updated }),
      });
      if (res.ok) {
        setSaveMessage({ type: "success", text: `"${target.title}" removed from catalog.` });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to persist story deletion." });
    }

    if (isStoryModalOpen && modalStoryIdx === idx) {
      closeStoryModal();
    }
  }

  async function handleToggleHeroDirect(idx: number) {
    const next = [...stories];
    const target = next[idx];
    if (!target) return;

    const nextIsHero = !target.isHero;
    const heroCountOther = next.filter((s, i) => i !== idx && s.isHero).length;

    if (nextIsHero && heroCountOther >= 10) {
      setSaveMessage({
        type: "error",
        text: "Hero Carousel is limited to 10 stories. Remove one before adding another.",
      });
      return;
    }

    next[idx] = {
      ...target,
      isHero: nextIsHero,
      heroNumber: nextIsHero
        ? target.heroNumber || getNextAvailableHeroNumber(idx)
        : target.heroNumber,
      heroBadge: nextIsHero ? (target.heroBadge || "Featured story") : target.heroBadge,
      heroCtaText: nextIsHero ? (target.heroCtaText || "Read full story") : target.heroCtaText,
      heroImageUrl: nextIsHero ? (target.heroImageUrl || target.imageUrl || "/images/hero/gta6-trailer.jpg") : target.heroImageUrl,
      heroDescription: nextIsHero ? (target.heroDescription || target.description || "") : target.heroDescription,
    };

    setStories(next);

    try {
      const res = await fetch("/api/stories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stories: next }),
      });
      if (res.ok) {
        setSaveMessage({
          type: "success",
          text: nextIsHero
            ? `"${target.title}" added to Hero Carousel.`
            : `"${target.title}" removed from Hero Carousel.`,
        });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update hero placement." });
    }
  }

  async function handleToggleStoryActive(idx: number) {
    const next = [...stories];
    const target = next[idx];
    if (!target) return;

    const currentlyActive = target.isActive !== false;
    const nextIsActive = !currentlyActive;

    next[idx] = {
      ...target,
      isActive: nextIsActive,
    };

    setStories(next);

    try {
      const res = await fetch("/api/stories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stories: next }),
      });
      if (res.ok) {
        setSaveMessage({
          type: "success",
          text: nextIsActive
            ? `"${target.title}" is now active and visible on the website.`
            : `"${target.title}" deactivated and hidden from the website.`,
        });
      } else {
        setSaveMessage({ type: "error", text: "Failed to update story status." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update story status." });
    }
  }

  // -----------------------------------------------------------------
  // 2. Trending Games (List & Modal) methods
  // -----------------------------------------------------------------
  function openAddGameModal() {
    const newSlug = `game-${Date.now()}`;
    const newGame: TrendingGame = {
      id: newSlug,
      slug: newSlug,
      title: "",
      category: getSectionCategories("games")[0]?.name || "Action / Adventure",
      imageUrl: "/images/games/gta-vi.jpg",
      isFeatured: false,
      isActive: true,
      description: "",
      href: `/games/${newSlug}`,
      content: `<h2>Game Overview &amp; Intelligence</h2>\n<p>Welcome to the official game hub on <strong>TheGamerX</strong>.</p>\n\n<h3>Highlights &amp; Features</h3>\n<ul>\n  <li>Next-generation visuals and immersive open-world mechanics.</li>\n  <li>Verified benchmarks, technical analysis, and developer updates.</li>\n</ul>\n\n<blockquote>\n  <p>"A bold new chapter pushing hardware performance to new boundaries."</p>\n</blockquote>\n\n<p>Stay tuned to <strong>TheGamerX</strong> for daily updates, guides, and patch breakdowns.</p>`,
    };
    setModalGame(newGame);
    setModalGameIdx(null);
    setModalGameMarkdownTab("write");
    setIsGameModalOpen(true);
  }

  function openEditGameModal(idx: number) {
    const target = games[idx];
    if (!target) return;
    setModalGame({ ...target });
    setModalGameIdx(idx);
    setModalGameMarkdownTab("write");
    setIsGameModalOpen(true);
  }

  function closeGameModal() {
    setIsGameModalOpen(false);
    setModalGame(null);
    setModalGameIdx(null);
  }

  function updateModalGame<K extends keyof TrendingGame>(field: K, value: TrendingGame[K]) {
    setModalGame((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, [field]: value };
      if (field === "title" && modalGameIdx === null) {
        const autoSlug = String(value)
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        if (autoSlug) {
          updated.slug = autoSlug;
          updated.href = `/games/${autoSlug}`;
        }
      }
      return updated;
    });
  }

  function handleModalGameSlugChange(rawSlug: string) {
    const sanitized = rawSlug.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setModalGame((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slug: sanitized,
        href: `/games/${sanitized}`,
      };
    });
  }

  function toggleModalGameFeatured() {
    setModalGame((prev) => (prev ? { ...prev, isFeatured: !prev.isFeatured } : prev));
  }

  function handleToggleFeaturedDirect(idx: number) {
    const updated = games.map((g, i) => (i === idx ? { ...g, isFeatured: !g.isFeatured } : g));
    setGames(updated);
  }

  async function handleToggleGameActive(idx: number) {
    const next = [...games];
    const target = next[idx];
    if (!target) return;

    const currentlyActive = target.isActive !== false;
    const nextIsActive = !currentlyActive;

    next[idx] = {
      ...target,
      isActive: nextIsActive,
    };

    setGames(next);

    try {
      const res = await fetch("/api/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ games: next }),
      });
      if (res.ok) {
        setSaveMessage({
          type: "success",
          text: nextIsActive
            ? `"${target.title}" is now active and visible on the website.`
            : `"${target.title}" deactivated and hidden from the website.`,
        });
      } else {
        setSaveMessage({ type: "error", text: "Failed to update game status." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update game status." });
    }
  }

  function handleMoveGame(fromIdx: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? fromIdx - 1 : fromIdx + 1;
    if (targetIdx < 0 || targetIdx >= games.length) return;

    const copy = [...games];
    const temp = copy[fromIdx];
    copy[fromIdx] = copy[targetIdx];
    copy[targetIdx] = temp;

    setGames(copy);
  }

  function handleDeleteGameWithConfirm(idx: number) {
    const target = games[idx];
    if (!target) return;
    if (games.length <= 1) {
      alert("At least one game is required in the carousel.");
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete "${target.title || "this game"}"?`);
    if (!confirmed) return;

    const updated = games.filter((_, i) => i !== idx);
    setGames(updated);
    if (isGameModalOpen && modalGameIdx === idx) {
      closeGameModal();
    }
  }

  function insertModalGameMarkdown(prefix: string, suffix: string = "") {
    const textarea = document.getElementById("modal-game-markdown-editor") as HTMLTextAreaElement | null;
    if (!textarea || !modalGame) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || "text";
    const replacement = `${prefix}${selected}${suffix}`;

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateModalGame("content", newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  }

  async function handleModalGameImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        updateModalGame("imageUrl", data.url);
      } else {
        setUploadError(data.message || "Failed to upload image");
      }
    } catch {
      setUploadError("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
      if (modalGameFileInputRef.current) modalGameFileInputRef.current.value = "";
    }
  }

  async function handleSaveGames() {
    setIsSavingGames(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ games }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: "Trending games order saved successfully." });
        if (data.games) {
          setGames(data.games);
        }
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save trending games." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error saving trending games. Please verify server connection." });
    } finally {
      setIsSavingGames(false);
    }
  }

  async function handleSaveModalGame() {
    if (!modalGame) return;
    if (!modalGame.title.trim()) {
      alert("Please provide a game title.");
      return;
    }

    const cleanSlug = modalGame.slug?.trim() || `game-${Date.now()}`;
    const finalizedGame: TrendingGame = {
      ...modalGame,
      title: modalGame.title.trim(),
      slug: cleanSlug,
      href: `/games/${cleanSlug}`,
      id: modalGame.id || cleanSlug,
    };

    let updatedGames: TrendingGame[];
    if (modalGameIdx === null) {
      updatedGames = [finalizedGame, ...games];
    } else {
      updatedGames = games.map((g, idx) => (idx === modalGameIdx ? finalizedGame : g));
    }

    setGames(updatedGames);
    setIsSavingGames(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ games: updatedGames }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: `"${finalizedGame.title}" saved successfully.` });
        if (data.games) {
          setGames(data.games);
        }
        closeGameModal();
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save game." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error connecting to server. Please try again." });
    } finally {
      setIsSavingGames(false);
    }
  }

  // -----------------------------------------------------------------
  // 3. Deep Industry Analysis (List & Modal) methods
  // -----------------------------------------------------------------
  function openAddArticleModal() {
    const newIdx = articles.length + 1;
    const newSlug = `analysis-${Date.now()}`;
    const todayFormatted = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const newArticle: IndustryArticle = {
      id: newSlug,
      slug: newSlug,
      number: String(newIdx).padStart(2, "0"),
      category: getSectionCategories("analysis")[0]?.name || "Market Report",
      title: "",
      description: "",
      date: todayFormatted,
      readTime: "5 min read",
      imageUrl: "/images/industry/ubisoft.jpg",
      isActive: true,
      href: `/analysis/${newSlug}`,
      content: `<h2>Executive Overview</h2>\n<p>Welcome to this comprehensive market report from <strong>TheGamerX Intelligence</strong>.</p>\n\n<h3>Strategic Takeaways</h3>\n<ul>\n  <li>Primary market indicators, publisher performance, and consumer sentiment.</li>\n  <li>Platform technology benchmarks and long-term economic shifts.</li>\n</ul>\n\n<blockquote>\n  <p>"Strategic insight into where interactive entertainment technology heads next."</p>\n</blockquote>\n\n<p>Stay tuned to <strong>TheGamerX</strong> for daily market intelligence and developer interviews.</p>`,
    };
    setModalArticle(newArticle);
    setModalArticleIdx(null);
    setModalArticleMarkdownTab("write");
    setIsArticleModalOpen(true);
  }

  function openEditArticleModal(idx: number) {
    const target = articles[idx];
    if (!target) return;
    setModalArticle({ ...target });
    setModalArticleIdx(idx);
    setModalArticleMarkdownTab("write");
    setIsArticleModalOpen(true);
  }

  function closeArticleModal() {
    setIsArticleModalOpen(false);
    setModalArticle(null);
    setModalArticleIdx(null);
  }

  function updateModalArticle<K extends keyof IndustryArticle>(field: K, value: IndustryArticle[K]) {
    setModalArticle((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, [field]: value };
      if (field === "title" && modalArticleIdx === null) {
        const autoSlug = String(value)
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        if (autoSlug) {
          updated.slug = autoSlug;
          updated.href = `/analysis/${autoSlug}`;
        }
      }
      return updated;
    });
  }

  function handleModalArticleSlugChange(rawSlug: string) {
    const sanitized = rawSlug.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setModalArticle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slug: sanitized,
        href: `/analysis/${sanitized}`,
      };
    });
  }

  function handleMoveArticle(fromIdx: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? fromIdx - 1 : fromIdx + 1;
    if (targetIdx < 0 || targetIdx >= articles.length) return;

    const copy = [...articles];
    const temp = copy[fromIdx];
    copy[fromIdx] = copy[targetIdx];
    copy[targetIdx] = temp;

    const renumbered = copy.map((a, idx) => ({
      ...a,
      number: String(idx + 1).padStart(2, "0"),
    }));

    setArticles(renumbered);
  }

  function handleDeleteArticleWithConfirm(idx: number) {
    const target = articles[idx];
    if (!target) return;
    if (articles.length <= 1) {
      alert("At least one analysis report is required in the section.");
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete "${target.title || "this report"}"?`);
    if (!confirmed) return;

    const updated = articles.filter((_, i) => i !== idx);
    const renumbered = updated.map((a, i) => ({
      ...a,
      number: String(i + 1).padStart(2, "0"),
    }));
    setArticles(renumbered);
    if (isArticleModalOpen && modalArticleIdx === idx) {
      closeArticleModal();
    }
  }

  async function handleToggleArticleActive(idx: number) {
    const next = [...articles];
    const target = next[idx];
    if (!target) return;

    const currentlyActive = target.isActive !== false;
    const nextIsActive = !currentlyActive;

    next[idx] = {
      ...target,
      isActive: nextIsActive,
    };

    setArticles(next);

    try {
      const res = await fetch("/api/analysis", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: next }),
      });
      if (res.ok) {
        setSaveMessage({
          type: "success",
          text: nextIsActive
            ? `"${target.title}" is now active and visible on the website.`
            : `"${target.title}" deactivated and hidden from the website.`,
        });
      } else {
        setSaveMessage({ type: "error", text: "Failed to update analysis report status." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Failed to update analysis report status." });
    }
  }

  function insertModalArticleMarkdown(prefix: string, suffix: string = "") {
    const textarea = document.getElementById("modal-article-markdown-editor") as HTMLTextAreaElement | null;
    if (!textarea || !modalArticle) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || "text";
    const replacement = `${prefix}${selected}${suffix}`;

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateModalArticle("content", newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  }

  async function handleModalArticleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        updateModalArticle("imageUrl", data.url);
      } else {
        setUploadError(data.message || "Failed to upload image");
      }
    } catch {
      setUploadError("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
      if (modalArticleFileInputRef.current) modalArticleFileInputRef.current.value = "";
    }
  }

  async function handleSaveArticles() {
    setIsSavingArticles(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/analysis", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: "Industry analysis reports order saved successfully." });
        if (data.articles) {
          setArticles(data.articles);
        }
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save industry analysis." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error saving industry analysis. Please verify server connection." });
    } finally {
      setIsSavingArticles(false);
    }
  }

  async function handleSaveModalArticle() {
    if (!modalArticle) return;
    if (!modalArticle.title.trim()) {
      alert("Please provide a report title / headline.");
      return;
    }

    const cleanSlug = modalArticle.slug?.trim() || `analysis-${Date.now()}`;
    const finalizedArticle: IndustryArticle = {
      ...modalArticle,
      title: modalArticle.title.trim(),
      slug: cleanSlug,
      href: `/analysis/${cleanSlug}`,
      id: modalArticle.id || cleanSlug,
    };

    let updatedArticles: IndustryArticle[];
    if (modalArticleIdx === null) {
      updatedArticles = [finalizedArticle, ...articles];
    } else {
      updatedArticles = articles.map((a, idx) => (idx === modalArticleIdx ? finalizedArticle : a));
    }

    const renumbered = updatedArticles.map((a, idx) => ({
      ...a,
      number: String(idx + 1).padStart(2, "0"),
    }));

    setArticles(renumbered);
    setIsSavingArticles(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/analysis", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: renumbered }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: `"${finalizedArticle.title}" saved successfully.` });
        if (data.articles) {
          setArticles(data.articles);
        }
        closeArticleModal();
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save industry report." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error connecting to server. Please try again." });
    } finally {
      setIsSavingArticles(false);
    }
  }

  // -----------------------------------------------------------------
  // 4. Hardware & Tech Handlers
  // -----------------------------------------------------------------
  function openAddHardwareModal() {
    const newSlug = `hw-${Date.now()}`;
    const todayFormatted = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const newItem: HardwareItem = {
      id: newSlug,
      slug: newSlug,
      title: "",
      category: (getSectionCategories("hardware")[0]?.name || "GPUs & CPUs") as HardwareItem["category"],
      specsBadge: "RTX 5090 • 32GB GDDR7",
      rating: "9.5 / 10 Editor's Choice",
      date: todayFormatted,
      readTime: "5 min read",
      imageUrl: "/images/reviews/rtx-5090.jpg",
      description: "",
      content: `<h2>Hardware Overview &amp; Benchmark Analysis</h2>\n<p>Write your breakdown, architectural analysis, and benchmark charts here.</p>\n\n<h3>Key Specifications</h3>\n<ul>\n  <li><strong>Architecture:</strong> Blackwell / RDNA</li>\n  <li><strong>Memory:</strong> High-speed GDDR7</li>\n  <li><strong>Target Display:</strong> 4K 144Hz / OLED</li>\n</ul>`,
      isFeatured: false,
      href: `/hardware/${newSlug}`,
    };
    setModalHardware(newItem);
    setModalHardwareIdx(null);
    setModalHardwareMarkdownTab("write");
    setIsHardwareModalOpen(true);
  }

  function openEditHardwareModal(idx: number) {
    const target = hardware[idx];
    if (!target) return;
    setModalHardware({ ...target });
    setModalHardwareIdx(idx);
    setModalHardwareMarkdownTab("write");
    setIsHardwareModalOpen(true);
  }

  function closeHardwareModal() {
    setIsHardwareModalOpen(false);
    setModalHardware(null);
    setModalHardwareIdx(null);
  }

  function updateModalHardware<K extends keyof HardwareItem>(field: K, value: HardwareItem[K]) {
    setModalHardware((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, [field]: value };
      if (field === "title" && modalHardwareIdx === null) {
        const autoSlug = String(value)
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        if (autoSlug) {
          updated.slug = autoSlug;
          updated.href = `/hardware/${autoSlug}`;
        }
      }
      return updated;
    });
  }

  function handleModalHardwareSlugChange(rawSlug: string) {
    const sanitized = rawSlug.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setModalHardware((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slug: sanitized,
        href: `/hardware/${sanitized}`,
      };
    });
  }

  function handleMoveHardware(fromIdx: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? fromIdx - 1 : fromIdx + 1;
    if (targetIdx < 0 || targetIdx >= hardware.length) return;

    const copy = [...hardware];
    const temp = copy[fromIdx];
    copy[fromIdx] = copy[targetIdx];
    copy[targetIdx] = temp;

    setHardware(copy);
  }

  function handleDeleteHardwareWithConfirm(idx: number) {
    const target = hardware[idx];
    if (!target) return;
    if (hardware.length <= 1) {
      alert("At least one hardware item is required in the section.");
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete "${target.title || "this hardware item"}"?`);
    if (!confirmed) return;

    const updated = hardware.filter((_, i) => i !== idx);
    setHardware(updated);
    if (isHardwareModalOpen && modalHardwareIdx === idx) {
      closeHardwareModal();
    }
  }

  function insertModalHardwareMarkdown(prefix: string, suffix: string = "") {
    const textarea = document.getElementById("modal-hardware-markdown-editor") as HTMLTextAreaElement | null;
    if (!textarea || !modalHardware) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || "text";
    const replacement = `${prefix}${selected}${suffix}`;

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateModalHardware("content", newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  }

  async function handleModalHardwareImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        updateModalHardware("imageUrl", data.url);
      } else {
        setUploadError(data.message || "Failed to upload image");
      }
    } catch {
      setUploadError("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
      if (modalHardwareFileInputRef.current) modalHardwareFileInputRef.current.value = "";
    }
  }

  async function handleSaveHardware() {
    setIsSavingHardware(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/hardware", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hardware }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: "Hardware items order saved successfully." });
        if (data.hardware) {
          setHardware(data.hardware);
        }
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save hardware items." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error saving hardware items. Please verify server connection." });
    } finally {
      setIsSavingHardware(false);
    }
  }

  async function handleSaveModalHardware() {
    if (!modalHardware) return;
    if (!modalHardware.title.trim()) {
      alert("Please provide a hardware item title.");
      return;
    }

    const cleanSlug = modalHardware.slug?.trim() || `hardware-${Date.now()}`;
    const finalizedItem: HardwareItem = {
      ...modalHardware,
      title: modalHardware.title.trim(),
      slug: cleanSlug,
      href: `/hardware/${cleanSlug}`,
      id: modalHardware.id || cleanSlug,
    };

    let updatedHardware: HardwareItem[];
    if (modalHardwareIdx === null) {
      updatedHardware = [finalizedItem, ...hardware];
    } else {
      updatedHardware = hardware.map((item, idx) => (idx === modalHardwareIdx ? finalizedItem : item));
    }

    setHardware(updatedHardware);
    setIsSavingHardware(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/hardware", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hardware: updatedHardware }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage({ type: "success", text: `"${finalizedItem.title}" saved successfully.` });
        if (data.hardware) {
          setHardware(data.hardware);
        }
        closeHardwareModal();
      } else {
        setSaveMessage({ type: "error", text: data.message || "Failed to save hardware item." });
      }
    } catch {
      setSaveMessage({ type: "error", text: "Error connecting to server. Please try again." });
    } finally {
      setIsSavingHardware(false);
    }
  }

  // 1. Loading screen
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080b11]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-xs text-slate-400">Loading console...</span>
        </div>
      </div>
    );
  }

  // 2. Clean, Quiet Login Screen with Exact Logo
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#080b11]">
        <div className="w-full max-w-sm">
          {/* Exact Brand Logo matching Header.tsx */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-lg overflow-hidden border border-blue-500/30 bg-[#080b11] shadow-md shadow-blue-500/20">
              <Image
                src="/logo.png"
                alt="TheGamerX logo"
                width={40}
                height={40}
                priority
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center">
              <Image
                src="/images/thegamerx-wordmark.png"
                alt="TheGamerX"
                width={150}
                height={22}
                priority
                className="h-6 w-auto object-contain drop-shadow-[0_0_8px_rgba(1,71,252,0.35)]"
              />
            </div>
          </div>

          <div className="bg-[#0e131f] border border-white/10 rounded-xl p-6 shadow-2xl">
            <div className="mb-5">
              <h1 className="text-sm font-semibold text-white">Content Studio Sign In</h1>
              <p className="text-xs text-slate-400 mt-0.5">Enter your editorial credentials to manage content.</p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 rounded-lg bg-slate-900 border border-red-900/50 text-red-300 text-xs">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition"
                />
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full mt-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 font-medium font-semibold text-xs tracking-wide transition disabled:opacity-50 cursor-pointer "
              >
                {isLoggingIn ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </div>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs text-slate-400 hover:text-white transition">
              &larr; Back to website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Stories references
  const heroCount = stories.filter((s) => s.isHero).length;
  const activeStoriesCount = stories.filter((s) => s.isActive !== false).length;
  const inactiveStoriesCount = stories.filter((s) => s.isActive === false).length;
  const leadStoriesCount = stories.filter((s) => s.isMain).length;

  // Filtered stories for clean table view
  const filteredStories = stories.filter((story) => {
    const query = storySearchQuery.trim().toLowerCase();
    let matchesSearch = true;
    if (query) {
      if (storySearchColumn === "title") {
        matchesSearch = story.title.toLowerCase().includes(query);
      } else if (storySearchColumn === "category") {
        matchesSearch = story.category.toLowerCase().includes(query);
      } else if (storySearchColumn === "slug") {
        matchesSearch = Boolean(story.slug && story.slug.toLowerCase().includes(query));
      } else {
        matchesSearch = Boolean(
          story.title.toLowerCase().includes(query) ||
            (story.slug && story.slug.toLowerCase().includes(query)) ||
            story.category.toLowerCase().includes(query) ||
            (story.description && story.description.toLowerCase().includes(query))
        );
      }
    }

    if (!matchesSearch) return false;

    if (storyFilter === "active") return story.isActive !== false;
    if (storyFilter === "inactive") return story.isActive === false;
    if (storyFilter === "hero") return story.isHero;
    if (storyFilter === "lead") return story.isMain;
    return true;
  });

  const storiesPerPage = 8;
  const totalStoryPages = Math.max(1, Math.ceil(filteredStories.length / storiesPerPage));
  const safeStoryPage = Math.min(storyPage, totalStoryPages);
  const paginatedStories = filteredStories.slice(
    (safeStoryPage - 1) * storiesPerPage,
    safeStoryPage * storiesPerPage
  );

  function downloadCsv(filename: string, headers: string[], rows: string[][]) {
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csvContent = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) => r.map((cell) => escapeCsv(cell)).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function renderTablePagination(
    currentPage: number,
    totalPages: number,
    totalItems: number,
    perPage: number,
    onPageChange: (page: number) => void,
    label: string
  ) {
    return (
      <div className="bg-[#111827] border-t border-[#1e293b] rounded-b-xl px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-400 tabular-nums">
          Showing{" "}
          <span className="text-slate-200 font-semibold">
            {totalItems === 0 ? 0 : (currentPage - 1) * perPage + 1}
          </span>
          &ndash;
          <span className="text-slate-200 font-semibold">
            {Math.min(currentPage * perPage, totalItems)}
          </span>{" "}
          of <span className="text-slate-200 font-semibold">{totalItems}</span> {label}
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="px-2.5 py-1 rounded-lg bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none text-xs transition cursor-pointer"
          >
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={`w-7 h-7 rounded-lg text-xs tabular-nums transition cursor-pointer flex items-center justify-center ${
                pageNum === currentPage
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40 font-bold"
                  : "bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white"
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="px-2.5 py-1 rounded-lg bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none text-xs transition cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    );
  }

  function handleExportStoriesCsv() {
    downloadCsv(
      "stories-export.csv",
      ["Title", "Slug", "Category", "Status", "Hero", "Lead Story", "Date", "Read Time"],
      filteredStories.map((s) => [
        s.title || "",
        s.slug || "",
        s.category || "News",
        s.isActive === false ? "Inactive" : "Active",
        s.isHero ? `Hero #${s.heroNumber || "01"}` : "No",
        s.isMain ? "Yes" : "No",
        s.date || "",
        s.readTime || "",
      ])
    );
  }

  // Modal rendered HTML preview (supports both HTML and legacy Markdown)
  const renderedModalMarkdown = modalStory?.content
    ? /<[a-z][\s\S]*>/i.test(modalStory.content)
      ? modalStory.content
      : (marked.parse(modalStory.content, { gfm: true, breaks: true }) as string)
    : "<p class='text-slate-500 text-sm'>No content written yet.</p>";

  // Games references & filtered list
  const featuredGamesCount = games.filter((g) => g.isFeatured).length;
  const activeGamesCount = games.filter((g) => g.isActive !== false).length;
  const inactiveGamesCount = games.filter((g) => g.isActive === false).length;
  const standardGamesCount = games.filter((g) => !g.isFeatured).length;
  const filteredGames = games.filter((game) => {
    if (gameFilter === "active" && game.isActive === false) return false;
    if (gameFilter === "inactive" && game.isActive !== false) return false;
    if (gameFilter === "featured" && !game.isFeatured) return false;
    if (gameFilter === "standard" && game.isFeatured) return false;
    if (gameSearchQuery.trim()) {
      const q = gameSearchQuery.toLowerCase();
      if (gameSearchColumn === "title") return (game.title || "").toLowerCase().includes(q);
      if (gameSearchColumn === "category") return (game.category || "").toLowerCase().includes(q);
      if (gameSearchColumn === "slug") return (game.slug || "").toLowerCase().includes(q);
      const matchTitle = (game.title || "").toLowerCase().includes(q);
      const matchCat = (game.category || "").toLowerCase().includes(q);
      const matchSlug = (game.slug || "").toLowerCase().includes(q);
      const matchDesc = (game.description || "").toLowerCase().includes(q);
      return matchTitle || matchCat || matchSlug || matchDesc;
    }
    return true;
  });
  const gamesPerPage = 8;
  const totalGamePages = Math.max(1, Math.ceil(filteredGames.length / gamesPerPage));
  const safeGamePage = Math.min(gamePage, totalGamePages);
  const paginatedGames = filteredGames.slice((safeGamePage - 1) * gamesPerPage, safeGamePage * gamesPerPage);
  function handleExportGamesCsv() {
    downloadCsv(
      "trending-games-export.csv",
      ["Title", "Slug", "Category", "Status", "Featured"],
      filteredGames.map((g) => [
        g.title || "",
        g.slug || "",
        g.category || "Action / Adventure",
        g.isActive === false ? "Inactive" : "Active",
        g.isFeatured ? "Yes" : "No",
      ])
    );
  }
  const renderedModalGameMarkdown = modalGame?.content
    ? /<[a-z][\s\S]*>/i.test(modalGame.content)
      ? modalGame.content
      : (marked.parse(modalGame.content, { gfm: true, breaks: true }) as string)
    : "<p class='text-slate-500 text-sm'>No content written yet.</p>";

  // Industry Analysis references & filtered list
  const activeArticlesCount = articles.filter((a) => a.isActive !== false).length;
  const inactiveArticlesCount = articles.filter((a) => a.isActive === false).length;
  const filteredArticles = articles.filter((article) => {
    if (articleFilter === "active" && article.isActive === false) return false;
    if (articleFilter === "inactive" && article.isActive !== false) return false;
    if (
      articleFilter !== "all" &&
      articleFilter !== "active" &&
      articleFilter !== "inactive" &&
      article.category?.toLowerCase() !== articleFilter.toLowerCase()
    ) {
      return false;
    }
    if (articleSearchQuery.trim()) {
      const q = articleSearchQuery.toLowerCase();
      if (articleSearchColumn === "title") return (article.title || "").toLowerCase().includes(q);
      if (articleSearchColumn === "category") return (article.category || "").toLowerCase().includes(q);
      if (articleSearchColumn === "slug") return (article.slug || "").toLowerCase().includes(q);
      const matchTitle = (article.title || "").toLowerCase().includes(q);
      const matchCat = (article.category || "").toLowerCase().includes(q);
      const matchSlug = (article.slug || "").toLowerCase().includes(q);
      const matchDesc = (article.description || "").toLowerCase().includes(q);
      return matchTitle || matchCat || matchSlug || matchDesc;
    }
    return true;
  });
  const articlesPerPage = 8;
  const totalArticlePages = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
  const safeArticlePage = Math.min(articlePage, totalArticlePages);
  const paginatedArticles = filteredArticles.slice(
    (safeArticlePage - 1) * articlesPerPage,
    safeArticlePage * articlesPerPage
  );
  function handleExportArticlesCsv() {
    downloadCsv(
      "industry-analysis-export.csv",
      ["Number", "Title", "Slug", "Category", "Status", "Date", "Read Time"],
      filteredArticles.map((a) => [
        a.number || "",
        a.title || "",
        a.slug || "",
        a.category || "Market Report",
        a.isActive === false ? "Inactive" : "Active",
        a.date || "",
        a.readTime || "",
      ])
    );
  }
  const renderedModalArticleMarkdown = modalArticle?.content
    ? /<[a-z][\s\S]*>/i.test(modalArticle.content)
      ? modalArticle.content
      : (marked.parse(modalArticle.content, { gfm: true, breaks: true }) as string)
    : "<p class='text-slate-500 text-sm'>No content written yet.</p>";

  // Hardware references & filtered list
  const featuredHardwareCount = hardware.filter((h) => h.isFeatured).length;
  const filteredHardware = hardware.filter((item) => {
    if (hardwareFilter === "featured" && !item.isFeatured) return false;
    if (hardwareFilter !== "all" && hardwareFilter !== "featured" && item.category?.toLowerCase() !== hardwareFilter.toLowerCase()) {
      return false;
    }
    if (hardwareSearchQuery.trim()) {
      const q = hardwareSearchQuery.toLowerCase();
      if (hardwareSearchColumn === "title") return (item.title || "").toLowerCase().includes(q);
      if (hardwareSearchColumn === "category") return (item.category || "").toLowerCase().includes(q);
      if (hardwareSearchColumn === "specs") return (item.specsBadge || "").toLowerCase().includes(q);
      const matchTitle = (item.title || "").toLowerCase().includes(q);
      const matchCat = (item.category || "").toLowerCase().includes(q);
      const matchSlug = (item.slug || "").toLowerCase().includes(q);
      const matchDesc = (item.description || "").toLowerCase().includes(q);
      const matchSpecs = (item.specsBadge || "").toLowerCase().includes(q);
      return matchTitle || matchCat || matchSlug || matchDesc || matchSpecs;
    }
    return true;
  });
  const hardwarePerPage = 8;
  const totalHardwarePages = Math.max(1, Math.ceil(filteredHardware.length / hardwarePerPage));
  const safeHardwarePage = Math.min(hardwarePage, totalHardwarePages);
  const paginatedHardware = filteredHardware.slice(
    (safeHardwarePage - 1) * hardwarePerPage,
    safeHardwarePage * hardwarePerPage
  );
  function handleExportHardwareCsv() {
    downloadCsv(
      "hardware-export.csv",
      ["Title", "Slug", "Category", "Specs", "Rating", "Featured", "Date"],
      filteredHardware.map((h) => [
        h.title || "",
        h.slug || "",
        h.category || "",
        h.specsBadge || "",
        h.rating || "",
        h.isFeatured ? "Yes" : "No",
        h.date || "",
      ])
    );
  }
  const renderedModalHardwareMarkdown = modalHardware?.content
    ? /<[a-z][\s\S]*>/i.test(modalHardware.content)
      ? modalHardware.content
      : (marked.parse(modalHardware.content, { gfm: true, breaks: true }) as string)
    : "<p class='text-slate-500 text-sm'>No content written yet.</p>";

  // Pitches references & filtered list
  const pendingPitchesCount = pitches.filter((p) => p.status === "pending").length;
  const underReviewPitchesCount = pitches.filter((p) => p.status === "under_review").length;
  const acceptedPitchesCount = pitches.filter((p) => p.status === "accepted").length;
  const declinedPitchesCount = pitches.filter((p) => p.status === "declined").length;
  const filteredPitches = pitches.filter((p) => {
    if (pitchFilter !== "all" && p.status !== pitchFilter) return false;
    if (pitchSearchQuery.trim()) {
      const q = pitchSearchQuery.toLowerCase();
      if (pitchSearchColumn === "title") return p.title.toLowerCase().includes(q);
      if (pitchSearchColumn === "writer") return p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
      if (pitchSearchColumn === "category") return p.category.toLowerCase().includes(q);
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.pitch.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }
    return true;
  });
  const pitchesPerPage = 8;
  const totalPitchPages = Math.max(1, Math.ceil(filteredPitches.length / pitchesPerPage));
  const safePitchPage = Math.min(pitchPage, totalPitchPages);
  const paginatedPitches = filteredPitches.slice(
    (safePitchPage - 1) * pitchesPerPage,
    safePitchPage * pitchesPerPage
  );
  function handleExportPitchesCsv() {
    downloadCsv(
      "writer-pitches-export.csv",
      ["ID", "Title", "Writer", "Email", "Category", "Status", "Words", "Received"],
      filteredPitches.map((p) => [
        p.id || "",
        p.title || "",
        p.name || "",
        p.email || "",
        p.category || "",
        p.status || "",
        p.estimatedWords || "",
        p.createdAt || "",
      ])
    );
  }

  return (
    <div className="min-h-screen flex bg-[#080b11] text-slate-200 relative selection:bg-blue-600 selection:text-white">
      {/* Mobile Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden cursor-pointer"
        />
      )}

      {/* ADJUSTABLE & COLLAPSIBLE SIDEBAR */}
      <aside
        style={{ width: isSidebarCollapsed ? 76 : sidebarWidth }}
        className={`fixed inset-y-0 left-0 z-50 lg:static flex flex-col bg-[#0a0e17] border-r border-white/10 flex-shrink-0 relative ${
          isResizing ? "transition-none select-none" : "transition-[width] duration-200"
        } ${
          isMobileSidebarOpen ? "translate-x-0 !w-72" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Sidebar Header (Logo + Collapse/Expand Toggle) */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 flex-shrink-0">
          <Link
            href="/"
            className={`flex items-center gap-3 overflow-hidden ${
              isSidebarCollapsed ? "justify-center w-full" : ""
            }`}
            title="TheGamerX Studio"
          >
            <div className="relative flex items-center justify-center w-9 h-9 rounded-lg overflow-hidden border border-blue-500/30 bg-[#080b11] shadow-md shadow-blue-500/20 flex-shrink-0">
              <Image
                src="/logo.png"
                alt="TheGamerX logo"
                width={36}
                height={36}
                priority
                className="w-full h-full object-cover"
              />
            </div>
            {!isSidebarCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <Image
                  src="/images/thegamerx-wordmark.png"
                  alt="TheGamerX"
                  width={130}
                  height={20}
                  priority
                  className="h-4.5 w-auto object-contain drop-shadow-[0_0_8px_rgba(1,71,252,0.35)]"
                />
                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  Studio
                </span>
              </div>
            )}
          </Link>

          {/* Collapse button for desktop */}
          {!isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarCollapsed(true)}
              title="Collapse sidebar"
              className="hidden lg:flex w-7 h-7 rounded-md items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {isSidebarCollapsed && (
          <div className="hidden lg:flex justify-center py-2 border-b border-white/5">
            <button
              onClick={() => setIsSidebarCollapsed(false)}
              title="Expand sidebar"
              className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Navigation Items in Sidebar */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
          <div>
            {!isSidebarCollapsed && (
              <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                Content Management
              </span>
            )}
            <nav className="space-y-1.5">
              {/* 1. Stories & Articles */}
              <div>
                <button
                  onClick={() => navigateToSection("stories", "items")}
                  title={isSidebarCollapsed ? `Stories & Articles (${stories.length})` : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                    activeSection === "stories" && activeSubView === "items"
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                  {!isSidebarCollapsed && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">Stories & Articles</span>
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                        {stories.length}
                      </span>
                    </div>
                  )}
                </button>
                {!isSidebarCollapsed && (
                  <div className="ml-4 pl-3 border-l border-slate-800 mt-1">
                    <button
                      onClick={() => navigateToSection("stories", "categories")}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer text-left ${
                        activeSection === "stories" && activeSubView === "categories"
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        <span>Category</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#111827] text-slate-400">
                        {getSectionCategories("stories").length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Trending Games */}
              <div>
                <button
                  onClick={() => navigateToSection("games", "items")}
                  title={isSidebarCollapsed ? `Trending Games (${games.length})` : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                    activeSection === "games" && activeSubView === "items"
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {!isSidebarCollapsed && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">Trending Games</span>
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                        {games.length}
                      </span>
                    </div>
                  )}
                </button>
                {!isSidebarCollapsed && (
                  <div className="ml-4 pl-3 border-l border-slate-800 mt-1">
                    <button
                      onClick={() => navigateToSection("games", "categories")}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer text-left ${
                        activeSection === "games" && activeSubView === "categories"
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        <span>Category</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#111827] text-slate-400">
                        {getSectionCategories("games").length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Deep Industry Analysis */}
              <div>
                <button
                  onClick={() => navigateToSection("analysis", "items")}
                  title={isSidebarCollapsed ? `Deep Industry Analysis (${articles.length})` : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                    activeSection === "analysis" && activeSubView === "items"
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  {!isSidebarCollapsed && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">Deep Industry Analysis</span>
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                        {articles.length}
                      </span>
                    </div>
                  )}
                </button>
                {!isSidebarCollapsed && (
                  <div className="ml-4 pl-3 border-l border-slate-800 mt-1">
                    <button
                      onClick={() => navigateToSection("analysis", "categories")}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer text-left ${
                        activeSection === "analysis" && activeSubView === "categories"
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        <span>Category</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#111827] text-slate-400">
                        {getSectionCategories("analysis").length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Hardware & Gear */}
              <div>
                <button
                  onClick={() => navigateToSection("hardware", "items")}
                  title={isSidebarCollapsed ? `Hardware & Gear (${hardware.length})` : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                    activeSection === "hardware" && activeSubView === "items"
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                  {!isSidebarCollapsed && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">Hardware & Gear</span>
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                        {hardware.length}
                      </span>
                    </div>
                  )}
                </button>
                {!isSidebarCollapsed && (
                  <div className="ml-4 pl-3 border-l border-slate-800 mt-1">
                    <button
                      onClick={() => navigateToSection("hardware", "categories")}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-medium transition cursor-pointer text-left ${
                        activeSection === "hardware" && activeSubView === "categories"
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                          : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        <span>Category</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#111827] text-slate-400">
                        {getSectionCategories("hardware").length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 5. Writer Pitches */}
              <button
                onClick={() => navigateToSection("pitches", "items")}
                title={isSidebarCollapsed ? `Writer Pitches (${pitches.length})` : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                  activeSection === "pitches"
                    ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                {!isSidebarCollapsed && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">Writer Pitches</span>
                    <div className="flex items-center gap-1.5 ml-2">
                      {pendingPitchesCount > 0 && (
                        <span className="w-2 h-2 rounded-full bg-blue-400" title={`${pendingPitchesCount} pending`} />
                      )}
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                        {pitches.length}
                      </span>
                    </div>
                  </div>
                )}
              </button>

              {/* 6. Media Library (ImageKit.io) */}
              <button
                onClick={() => navigateToSection("media", "items")}
                title={isSidebarCollapsed ? `Media Library (${mediaFiles.length})` : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer text-left ${
                  activeSection === "media"
                    ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                } ${isSidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {!isSidebarCollapsed && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">Media Library</span>
                    <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#141b2a] text-blue-300 border border-blue-500/20">
                      {mediaFiles.length}
                    </span>
                  </div>
                )}
              </button>
            </nav>
          </div>

          {/* Quick Shortcuts */}
          <div>
            {!isSidebarCollapsed && (
              <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                Quick Links
              </span>
            )}
            <nav className="space-y-1">
              <Link
                href="/"
                target="_blank"
                title={isSidebarCollapsed ? "View live site" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition ${
                  isSidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <svg className="w-4 h-4 flex-shrink-0 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                {!isSidebarCollapsed && <span className="truncate">View live site</span>}
              </Link>

              <Link
                href="/write-for-us"
                target="_blank"
                title={isSidebarCollapsed ? "Write For Us page" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition ${
                  isSidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <svg className="w-4 h-4 flex-shrink-0 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                {!isSidebarCollapsed && <span className="truncate">Write For Us page</span>}
              </Link>

              <Link
                href="/forum"
                target="_blank"
                title={isSidebarCollapsed ? "View community forum" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition ${
                  isSidebarCollapsed ? "justify-center px-0" : ""
                }`}
              >
                <svg className="w-4 h-4 flex-shrink-0 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
                {!isSidebarCollapsed && <span className="truncate">View community forum</span>}
              </Link>
            </nav>
          </div>
        </div>

        {/* Sidebar Footer with User Profile and Sign out */}
        <div className="p-3 border-t border-white/10 bg-[#080b11]/80 flex-shrink-0">
          <div className={`flex items-center gap-2.5 ${isSidebarCollapsed ? "justify-center" : "justify-between"}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center font-bold text-xs flex-shrink-0">
                {currentUser ? currentUser.charAt(0).toUpperCase() : "A"}
              </div>
              {!isSidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200 truncate">{currentUser || "Admin"}</p>
                  <p className="text-[10px] text-slate-500">Administrator</p>
                </div>
              )}
            </div>
            {!isSidebarCollapsed && (
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 transition cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            )}
          </div>
          {isSidebarCollapsed && (
            <button
              onClick={handleLogout}
              title="Sign out"
              className="w-full mt-2 p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 transition flex items-center justify-center cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>

        {/* Drag Resize Handle (Desktop Only) */}
        {!isSidebarCollapsed && (
          <div
            onMouseDown={startResizing}
            onDoubleClick={() => setSidebarWidth(260)}
            title="Drag to resize sidebar width, double-click to reset"
            className="hidden lg:block absolute top-0 right-0 w-1.5 h-full hover:w-2 bg-transparent hover:bg-blue-500/50 active:bg-blue-500 cursor-col-resize transition-all z-20 group"
          >
            <div className="absolute top-1/2 -translate-y-1/2 right-0 w-0.5 h-10 bg-white/20 group-hover:bg-blue-400 rounded-full" />
          </div>
        )}
      </aside>

      {/* MAIN WORKSPACE WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Sleek Top Navbar */}
        <header className="h-16 border-b border-white/10 bg-[#080b11]/90 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              title="Open menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Breadcrumb / Title */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Dashboard</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-200 font-semibold tracking-wide">
                {activeSection === "stories" && "Stories & Articles"}
                {activeSection === "games" && "Trending Games"}
                {activeSection === "analysis" && "Deep Industry Analysis"}
                {activeSection === "hardware" && "Hardware & Gear"}
                {activeSection === "pitches" && "Writer Pitches & Submissions"}
                {activeSection === "media" && "Media Library (ImageKit.io)"}
              </span>
              {activeSubView === "categories" && activeSection !== "pitches" && (
                <>
                  <span className="text-slate-600">/</span>
                  <span className="text-white font-semibold">Category</span>
                </>
              )}
            </div>
          </div>

          {/* Right Header items */}
          <div className="flex items-center gap-4 text-xs">
            <Link
              href="/"
              target="_blank"
              className="text-slate-400 hover:text-white transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/5 border border-white/5"
            >
              <span>View live site</span>
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>

            <span className="hidden sm:inline-block text-slate-700">|</span>

            <button
              onClick={handleLogout}
              className="hidden sm:inline-block text-slate-400 hover:text-red-400 transition cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">

        {/* Global Feedback Alert */}
        {saveMessage && (
          <div
            className={`mb-6 p-3 rounded-lg text-xs font-medium border flex items-center justify-between ${
              saveMessage.type === "success"
                ? "bg-blue-500/10 border-blue-500/30 text-blue-200"
                : "bg-slate-900 border-red-900/50 text-red-300"
            }`}
          >
            <span>{saveMessage.text}</span>
            <button
              onClick={() => setSaveMessage(null)}
              className="text-slate-400 hover:text-white cursor-pointer ml-3 text-xs"
            >
              &times;
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* SECTION CATEGORIES MANAGER (PER SECTION) */}
        {/* =================================================================== */}
        {activeSubView === "categories" && activeSection !== "pitches" && (() => {
          const currentCatSection = activeSection as CategorySection;
          const sectionLabel =
            currentCatSection === "stories"
              ? "Stories & Articles"
              : currentCatSection === "games"
              ? "Trending Games"
              : currentCatSection === "analysis"
              ? "Deep Industry Analysis"
              : "Hardware & Gear";

          const sectionCats = getSectionCategories(currentCatSection);
          const filteredCats = sectionCats.filter((cat) => {
            const q = categorySearchQuery.trim().toLowerCase();
            if (!q) return true;
            return (
              cat.name.toLowerCase().includes(q) ||
              cat.slug.toLowerCase().includes(q) ||
              (cat.description && cat.description.toLowerCase().includes(q))
            );
          });

          const catsPerPage = 8;
          const totalCatPages = Math.max(1, Math.ceil(filteredCats.length / catsPerPage));
          const safeCatPage = Math.min(categoryPage, totalCatPages);
          const paginatedCats = filteredCats.slice((safeCatPage - 1) * catsPerPage, safeCatPage * catsPerPage);

          const countUsage = (catName: string) => {
            const lower = catName.toLowerCase();
            if (currentCatSection === "stories") return stories.filter((s) => (s.category || "").toLowerCase() === lower).length;
            if (currentCatSection === "games") return games.filter((g) => (g.category || "").toLowerCase() === lower).length;
            if (currentCatSection === "analysis") return articles.filter((a) => (a.category || "").toLowerCase() === lower).length;
            return hardware.filter((h) => (h.category || "").toLowerCase() === lower).length;
          };

          return (
            <div className="space-y-5">
              {/* Top Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
                <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <span>Admin</span>
                </Link>
                <span className="text-slate-600">&gt;</span>
                <button
                  type="button"
                  onClick={() => navigateToSection(currentCatSection, "items")}
                  className="hover:text-white transition cursor-pointer"
                >
                  {sectionLabel}
                </button>
                <span className="text-slate-600">&gt;</span>
                <span className="text-white font-semibold">Category</span>
              </nav>

              {/* Card 1 — Header Card */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-xl font-bold text-white tracking-tight">{sectionLabel} &mdash; Categories</h1>
                    <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                      {sectionCats.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Create and manage categories for {sectionLabel}. These categories appear in the dropdown when creating or editing items.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateToSection(currentCatSection, "items")}
                    className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer"
                  >
                    Back to {sectionLabel}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAddCategoryModal(currentCatSection)}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add category</span>
                  </button>
                </div>
              </div>

              {/* Card 2 — Section Quick-Switch Strip */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {(
                    [
                      { key: "stories" as const, label: "Stories & Articles" },
                      { key: "games" as const, label: "Trending Games" },
                      { key: "analysis" as const, label: "Deep Industry Analysis" },
                      { key: "hardware" as const, label: "Hardware & Gear" },
                    ]
                  ).map((tab) => {
                    const isActiveTab = currentCatSection === tab.key;
                    const count = getSectionCategories(tab.key).length;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setCategorySearchQuery("");
                          setCategoryPage(1);
                          navigateToSection(tab.key, "categories");
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                          isActiveTab
                            ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                            : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                            isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card 3 — Search & Export Toolbar */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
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
                    value={categorySearchQuery}
                    onChange={(e) => {
                      setCategorySearchQuery(e.target.value);
                      setCategoryPage(1);
                    }}
                    placeholder={`Search ${sectionLabel.toLowerCase()} categories...`}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `${currentCatSection}-categories.csv`,
                      ["Name", "Slug", "Section", "Description", "Items Using"],
                      filteredCats.map((c) => [
                        c.name,
                        c.slug,
                        c.section,
                        c.description || "",
                        String(countUsage(c.name)),
                      ])
                    )
                  }
                  className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Card 4 — Data Table Card */}
              {isLoadingCategories ? (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                  Loading categories...
                </div>
              ) : filteredCats.length === 0 ? (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                  <p className="text-sm text-slate-200 font-semibold">No categories found</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {categorySearchQuery
                      ? `No category matches "${categorySearchQuery}".`
                      : `Create your first category for ${sectionLabel}.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => openAddCategoryModal(currentCatSection)}
                    className="mt-4 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    + Add category
                  </button>
                </div>
              ) : (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                  <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    <div className="col-span-4">Category</div>
                    <div className="col-span-3">Slug</div>
                    <div className="col-span-2">Items Using</div>
                    <div className="col-span-2">Created</div>
                    <div className="col-span-1 text-right">Actions</div>
                  </div>

                  <div className="divide-y divide-[#1e293b]">
                    {paginatedCats.map((cat, pageIdx) => {
                      const isMenuOpen = openMenuKey === `cat-${cat.id}`;
                      const openUpward = paginatedCats.length > 2 && pageIdx >= paginatedCats.length - 2;
                      const usageCount = countUsage(cat.name);

                      return (
                        <div
                          key={cat.id}
                          className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors"
                        >
                          <div className="md:col-span-4 min-w-0">
                            <h3
                              onClick={() => openEditCategoryModal(cat)}
                              className="text-sm font-bold text-slate-100 hover:text-white cursor-pointer truncate"
                            >
                              {cat.name}
                            </h3>
                            {cat.description && (
                              <p className="text-xs text-slate-400 truncate mt-0.5">{cat.description}</p>
                            )}
                          </div>

                          <div className="md:col-span-3 font-mono text-xs text-slate-400 truncate">
                            {cat.slug}
                          </div>

                          <div className="md:col-span-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349] tabular-nums">
                              {usageCount} {usageCount === 1 ? "item" : "items"}
                            </span>
                          </div>

                          <div className="md:col-span-2 text-xs text-slate-400 tabular-nums">
                            {new Date(cat.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </div>

                          <div className="md:col-span-1 flex items-center justify-end relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuKey(isMenuOpen ? null : `cat-${cat.id}`);
                              }}
                              aria-label="Category actions"
                              title="Actions"
                              className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                            >
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <circle cx="12" cy="5" r="1.75" />
                                <circle cx="12" cy="12" r="1.75" />
                                <circle cx="12" cy="19" r="1.75" />
                              </svg>
                            </button>

                            {isMenuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute right-0 ${
                                  openUpward ? "bottom-10" : "top-10"
                                } z-40 w-44 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    openEditCategoryModal(cat);
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                                >
                                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                  <span>Edit category</span>
                                </button>

                                <div className="my-1 border-t border-[#1e293b]" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    handleDeleteCategory(cat);
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                                >
                                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  <span>Delete category</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {renderTablePagination(safeCatPage, totalCatPages, filteredCats.length, catsPerPage, setCategoryPage, "categories")}
                </div>
              )}

              {/* Add / Edit Category Modal */}
              {isCategoryModalOpen && modalCategory && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) {
                      setIsCategoryModalOpen(false);
                      setModalCategory(null);
                    }
                  }}
                >
                  <form
                    onSubmit={handleSaveCategoryModal}
                    className="w-full max-w-md bg-[#0e131f] border border-[#1e293b] rounded-xl overflow-hidden shadow-2xl"
                  >
                    <div className="px-6 py-4 bg-[#111827] border-b border-[#1e293b] flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">
                        {editingCategoryId ? "Edit Category" : `New ${sectionLabel} Category`}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCategoryModalOpen(false);
                          setModalCategory(null);
                        }}
                        className="w-7 h-7 rounded-lg bg-[#0e131f] text-slate-400 hover:text-white border border-[#1e293b] flex items-center justify-center cursor-pointer"
                      >
                        &times;
                      </button>
                    </div>

                    <div className="p-6 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Category Name <span className="text-slate-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={modalCategory.name}
                          onChange={(e) => {
                            const nextName = e.target.value;
                            setModalCategory((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    name: nextName,
                                    slug: editingCategoryId ? prev.slug : slugifyCategoryName(nextName),
                                  }
                                : prev
                            );
                          }}
                          placeholder="e.g. Breaking News"
                          className="w-full px-3.5 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Slug</label>
                        <input
                          type="text"
                          value={modalCategory.slug}
                          onChange={(e) =>
                            setModalCategory((prev) => (prev ? { ...prev, slug: e.target.value } : prev))
                          }
                          placeholder="breaking-news"
                          className="w-full px-3.5 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 font-mono text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Description (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={modalCategory.description || ""}
                          onChange={(e) =>
                            setModalCategory((prev) => (prev ? { ...prev, description: e.target.value } : prev))
                          }
                          placeholder="Short note about this category..."
                          className="w-full px-3.5 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6]"
                        />
                      </div>
                    </div>

                    <div className="px-6 py-3.5 bg-[#111827] border-t border-[#1e293b] flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCategoryModalOpen(false);
                          setModalCategory(null);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingCategories}
                        className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {isSavingCategories ? "Saving..." : editingCategoryId ? "Save changes" : "Create category"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          );
        })()}

        {/* =================================================================== */}
        {/* SECTION 1: STORIES & ARTICLES MANAGER (LIST & MODAL) */}
        {/* =================================================================== */}
        {activeSubView === "items" && activeSection === "stories" && (
          <div className="space-y-5">
            {/* Top Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Admin</span>
              </Link>
              <span className="text-slate-600">&gt;</span>
              <span>Content</span>
              <span className="text-slate-600">&gt;</span>
              <span className="text-white font-semibold">Stories &amp; Articles</span>
            </nav>

            {/* Card 1 — Header Card */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-white tracking-tight">Stories &amp; Articles</h1>
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                    {stories.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Manage editorial stories, Hero Carousel placements, and full Markdown articles.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleSaveStories}
                  disabled={isSavingStories}
                  className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isSavingStories ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save order</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={openAddStoryModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add story</span>
                </button>
              </div>
            </div>

            {/* Card 2 — Status / Category Filter Strip */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all" as const, label: "All", count: stories.length },
                  { key: "active" as const, label: "Active", count: activeStoriesCount },
                  { key: "inactive" as const, label: "Inactive", count: inactiveStoriesCount },
                  { key: "hero" as const, label: "Featured", count: heroCount },
                  { key: "lead" as const, label: "Lead", count: leadStoriesCount },
                ].map((tab) => {
                  const isActiveTab = storyFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setStoryFilter(tab.key);
                        setStoryPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                        isActiveTab
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                          : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          isActiveTab
                            ? "bg-[#253349] text-white"
                            : "bg-[#111827] text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card 3 — Search & Export Toolbar */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
                <select
                  value={storySearchColumn}
                  onChange={(e) => {
                    setStorySearchColumn(e.target.value as "all" | "title" | "category" | "slug");
                    setStoryPage(1);
                  }}
                  aria-label="Select search column"
                  className="bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#3b82f6] transition cursor-pointer"
                >
                  <option value="all">Select Search Column...</option>
                  <option value="title">Title</option>
                  <option value="category">Category</option>
                  <option value="slug">Slug</option>
                </select>

                <div className="relative flex-1">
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
                    value={storySearchQuery}
                    onChange={(e) => {
                      setStorySearchQuery(e.target.value);
                      setStoryPage(1);
                    }}
                    placeholder={
                      storySearchColumn === "all"
                        ? "Search stories by title, category, or slug..."
                        : `Search by ${storySearchColumn}...`
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportStoriesCsv}
                className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>

            {/* Card 4 — Data Table Card */}
            {isLoadingStories ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                Loading stories...
              </div>
            ) : filteredStories.length === 0 ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                <p className="text-sm text-slate-200 font-semibold">No stories found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {storySearchQuery
                    ? `No story matches "${storySearchQuery}". Try another search.`
                    : "No stories in this filter category."}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {storySearchQuery && (
                    <button
                      type="button"
                      onClick={() => setStorySearchQuery("")}
                      className="px-3 py-1.5 rounded-lg bg-[#161e30] border border-[#253349] text-white text-xs hover:bg-[#253349] cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddStoryModal}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    + Add new story
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                {/* Table Header */}
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                  <div className="col-span-5">Story</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-1 text-center">Hero</div>
                  <div className="col-span-1">Published</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                {/* Table Rows */}
                <div className="divide-y divide-[#1e293b]">
                  {paginatedStories.map((story, pageIdx) => {
                    const originalIdx = stories.findIndex((s) => s.id === story.id);
                    const rowKey = story.id || String(originalIdx);
                    const isMenuOpen = openMenuKey === `story-${rowKey}`;
                    const openUpward = paginatedStories.length > 2 && pageIdx >= paginatedStories.length - 2;
                    const isStoryActive = story.isActive !== false;

                    return (
                      <div
                        key={rowKey}
                        className={`px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors ${
                          !isStoryActive ? "opacity-65" : ""
                        }`}
                      >
                        {/* Story Info */}
                        <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                          <div
                            onClick={() => openEditStoryModal(originalIdx)}
                            className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#111827] border border-[#1e293b] flex-shrink-0 cursor-pointer group"
                            title="Click to edit story"
                          >
                            {story.imageUrl ? (
                              <Image
                                src={story.imageUrl}
                                alt={story.title}
                                fill
                                sizes="56px"
                                className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-mono">
                                IMG
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3
                              onClick={() => openEditStoryModal(originalIdx)}
                              className="text-sm font-bold text-slate-100 hover:text-white transition cursor-pointer truncate"
                              title={story.title}
                            >
                              {story.title || "Untitled Story"}
                            </h3>
                            <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                              /stories/{story.slug}
                            </p>
                          </div>
                        </div>

                        {/* Category */}
                        <div className="md:col-span-2 flex items-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349]">
                            {story.category || "News"}
                          </span>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-2 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                              isStoryActive
                                ? "bg-[#161e30] text-white border-[#3b82f6]"
                                : "bg-[#0e131f] text-slate-500 border-[#1e293b]"
                            }`}
                          >
                            {isStoryActive ? "Active" : "Inactive"}
                          </span>
                          {story.isMain && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#253349] text-slate-100 border border-[#3b82f6]">
                              Lead
                            </span>
                          )}
                        </div>

                        {/* Hero Boolean Toggle */}
                        <div className="md:col-span-1 flex items-center md:justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleHeroDirect(originalIdx)}
                            title={story.isHero ? "Remove from Hero Carousel" : "Add to Hero Carousel"}
                            className={`w-6 h-6 rounded-md flex items-center justify-center transition cursor-pointer ${
                              story.isHero
                                ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40"
                                : "bg-[#111827] border border-[#253349] text-slate-500 hover:border-[#3b82f6]"
                            }`}
                          >
                            <svg className="w-3.5 h-3.5" fill={story.isHero ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                          </button>
                          {story.isHero && (
                            <span className="text-[10px] font-mono text-slate-400">
                              #{story.heroNumber || "01"}
                            </span>
                          )}
                        </div>

                        {/* Published */}
                        <div className="md:col-span-1 text-xs text-slate-400 tabular-nums">
                          <div className="truncate">{story.date || "May 2026"}</div>
                          <div className="text-[11px] text-slate-500 truncate">{story.readTime || "3 min"}</div>
                        </div>

                        {/* Actions (3-dot icon menu) */}
                        <div className="md:col-span-1 flex items-center justify-end relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuKey(isMenuOpen ? null : `story-${rowKey}`);
                            }}
                            aria-label="Story actions"
                            title="Actions"
                            className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <circle cx="12" cy="5" r="1.75" />
                              <circle cx="12" cy="12" r="1.75" />
                              <circle cx="12" cy="19" r="1.75" />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 ${
                                openUpward ? "bottom-10" : "top-10"
                              } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  openEditStoryModal(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <span>Edit story</span>
                              </button>

                              <Link
                                href={`/stories/${story.slug}`}
                                target="_blank"
                                onClick={() => setOpenMenuKey(null)}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                <span>View live</span>
                              </Link>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleToggleStoryActive(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>{isStoryActive ? "Deactivate" : "Activate"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleToggleHeroDirect(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                </svg>
                                <span>{story.isHero ? "Remove from Hero" : "Add to Hero"}</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === 0}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveStory(originalIdx, "up");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                                <span>Move up</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === stories.length - 1}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveStory(originalIdx, "down");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                                <span>Move down</span>
                              </button>

                              <div className="my-1 border-t border-[#1e293b]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleDeleteStoryWithConfirm(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete story</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Integrated TablePagination Footer */}
                <div className="bg-[#111827] border-t border-[#1e293b] rounded-b-xl px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-xs text-slate-400 tabular-nums">
                    Showing{" "}
                    <span className="text-slate-200 font-semibold">
                      {(safeStoryPage - 1) * storiesPerPage + 1}
                    </span>
                    &ndash;
                    <span className="text-slate-200 font-semibold">
                      {Math.min(safeStoryPage * storiesPerPage, filteredStories.length)}
                    </span>{" "}
                    of <span className="text-slate-200 font-semibold">{filteredStories.length}</span> stories
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeStoryPage <= 1}
                      onClick={() => setStoryPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none text-xs transition cursor-pointer"
                    >
                      Prev
                    </button>

                    {Array.from({ length: totalStoryPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setStoryPage(pageNum)}
                        className={`w-7 h-7 rounded-lg text-xs tabular-nums transition cursor-pointer flex items-center justify-center ${
                          pageNum === safeStoryPage
                            ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40 font-bold"
                            : "bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white"
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={safeStoryPage >= totalStoryPages}
                      onClick={() => setStoryPage((p) => Math.min(totalStoryPages, p + 1))}
                      className="px-2.5 py-1 rounded-lg bg-[#0e131f] text-slate-400 border border-[#1e293b] hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none text-xs transition cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================== */}
            {/* EDIT & ADD STORY MODAL */}
            {/* =================================================================== */}
            {isStoryModalOpen && modalStory && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto">
                <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#0e131f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Modal Sticky Header */}
                  <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs flex-shrink-0">
                        GX
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                            {modalStoryIdx === null ? "Add new story & blog" : "Edit story details"}
                          </h3>
                          {modalStory.isHero && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-slate-800 text-slate-200 border border-slate-700">
                              Hero carousel active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          {modalStory.title ? modalStory.title : "Fill in details below to publish or update."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Modal Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 text-xs text-slate-300">
                    {/* Story Essentials */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                        <span>1. Story Essentials</span>
                      </h4>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">
                          Story headline / title <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={modalStory.title}
                          onChange={(e) => updateModalStory("title", e.target.value)}
                          placeholder="e.g. The Witcher 4: New Gameplay Details Revealed"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>

                      {/* Excerpt / Summary */}
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">
                          Story excerpt / summary
                        </label>
                        <textarea
                          rows={2}
                          value={modalStory.description || ""}
                          onChange={(e) => updateModalStory("description", e.target.value)}
                          placeholder="Brief summary displayed on cards, social previews, and under the headline."
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition resize-none leading-relaxed"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-medium text-slate-400">
                              Category
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                closeStoryModal();
                                navigateToSection("stories", "categories");
                              }}
                              className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                            >
                              + Manage
                            </button>
                          </div>
                          <select
                            value={modalStory.category || ""}
                            onChange={(e) => updateModalStory("category", e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs focus:outline-none focus:border-slate-500 transition cursor-pointer"
                          >
                            {getSectionCategories("stories").map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                            {modalStory.category &&
                              !getSectionCategories("stories").some(
                                (c) => c.name.toLowerCase() === modalStory.category.toLowerCase()
                              ) && <option value={modalStory.category}>{modalStory.category}</option>}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">
                            Publication date
                          </label>
                          <input
                            type="date"
                            value={toDateInputValue(modalStory.date)}
                            onChange={(e) =>
                              updateModalStory("date", e.target.value ? formatFromDateInput(e.target.value) : "")
                            }
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs [color-scheme:dark] focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">
                            Estimated read time
                          </label>
                          <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                            <input
                              type="number"
                              min={1}
                              max={120}
                              value={getReadTimeMinutes(modalStory.readTime)}
                              onChange={(e) => {
                                const mins = Math.max(1, parseInt(e.target.value || "1", 10) || 1);
                                updateModalStory("readTime", `${mins} min read`);
                              }}
                              className="w-full px-3.5 py-2.5 bg-transparent text-white text-xs tabular-nums focus:outline-none"
                            />
                            <span className="px-3 py-2.5 text-xs text-slate-400 border-l border-white/10 bg-[#0e1322] whitespace-nowrap select-none">
                              min read
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">
                          URL slug path
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-2 rounded-lg bg-[#080b11] border border-white/10 text-slate-500 font-mono text-xs">
                            /stories/
                          </span>
                          <input
                            type="text"
                            value={modalStory.slug || ""}
                            onChange={(e) => handleModalSlugChange(e.target.value)}
                            placeholder="witcher-4-gameplay"
                            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Dynamic blog page route: <code className="text-slate-300 font-mono">/stories/{modalStory.slug || "your-slug"}</code>
                        </p>
                      </div>
                    </div>

                    {/* Featured Image & Media */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                        2. Featured Cover Image
                      </h4>

                      <div className="flex flex-col sm:flex-row items-start gap-4">
                        <div className="flex-1 w-full space-y-2">
                          <label className="block text-xs font-medium text-slate-400">
                            Image URL
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={modalStory.imageUrl}
                              onChange={(e) => updateModalStory("imageUrl", e.target.value)}
                              placeholder="/images/stories/... or https://..."
                              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openMediaPicker("Story Cover Image", (url) =>
                                  updateModalStory("imageUrl", url)
                                )
                              }
                              className="px-3.5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer flex-shrink-0"
                            >
                              Media Library
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Recommended size: <span className="text-slate-200 font-mono">1200 &times; 675 px</span> (16:9 widescreen, JPG/PNG/WebP).
                          </p>
                          {uploadError && (
                            <p className="text-[11px] text-red-400">{uploadError}</p>
                          )}
                        </div>

                        {/* Live Thumbnail Preview */}
                        {modalStory.imageUrl && (
                          <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-slate-900 border border-white/10 flex-shrink-0">
                            <Image
                              src={modalStory.imageUrl}
                              alt="Cover preview"
                              fill
                              sizes="128px"
                              className="object-cover object-center"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Hero Carousel Placement Card */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#0e131f] border border-slate-700 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                              3. Hero Carousel Placement{" "}
                              <span className="text-[11px] font-normal text-slate-400 normal-case">(Optional)</span>
                            </h4>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                              modalStory.isHero
                                ? "bg-slate-800 text-slate-200 border border-slate-700"
                                : "bg-slate-800 text-slate-400 border border-white/5"
                            }`}>
                              {modalStory.isHero ? "Featured in Carousel" : "Latest stories only"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Feature this story inside the top homepage carousel slider (max 10 stories).
                          </p>
                        </div>

                        {/* Toggle Button */}
                        <button
                          type="button"
                          onClick={toggleModalHero}
                          className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer flex items-center gap-1.5 shadow-sm ${
                            modalStory.isHero
                              ? "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40"
                              : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                          }`}
                        >
                          <span>&#9733;</span>
                          <span>{modalStory.isHero ? "Hero carousel enabled" : "Make it Hero Carousel"}</span>
                        </button>
                      </div>

                      {/* Expanded Hero Details */}
                      {modalStory.isHero && (
                        <div className="pt-2 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="relative">
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                                Carousel slide number
                              </label>
                              {(() => {
                                const currentNum = String(
                                  parseInt(modalStory.heroNumber || "1", 10) || 1
                                ).padStart(2, "0");
                                const takenByNumber = new Map<string, string>();
                                stories.forEach((s, i) => {
                                  if (i === modalStoryIdx || !s.isHero) return;
                                  const num = String(
                                    parseInt(s.heroNumber || "", 10)
                                  ).padStart(2, "0");
                                  if (num !== "NaN") {
                                    takenByNumber.set(num, s.title || "Another story");
                                  }
                                });
                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setIsHeroNumberDropdownOpen((prev) => !prev)
                                      }
                                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 hover:border-slate-500 text-white text-xs font-mono flex items-center justify-between transition cursor-pointer focus:outline-none focus:border-blue-500"
                                      aria-haspopup="listbox"
                                      aria-expanded={isHeroNumberDropdownOpen}
                                    >
                                      <span>{currentNum}</span>
                                      <span className="text-slate-400 text-[10px]">
                                        {isHeroNumberDropdownOpen ? "▲" : "▼"}
                                      </span>
                                    </button>
                                    {isHeroNumberDropdownOpen && (
                                      <>
                                        <div
                                          className="fixed inset-0 z-20"
                                          onClick={() => setIsHeroNumberDropdownOpen(false)}
                                        />
                                        <ul
                                          role="listbox"
                                          aria-label="Carousel slide number"
                                          className="absolute left-0 right-0 mt-1.5 z-30 rounded-lg bg-[#0b101b] border border-slate-700 shadow-2xl shadow-black/60 py-1 max-h-60 overflow-y-auto"
                                        >
                                          {Array.from({ length: 10 }, (_, idx) => {
                                            const num = String(idx + 1).padStart(2, "0");
                                            const occupiedBy = takenByNumber.get(num);
                                            const isSelected = num === currentNum;
                                            const isDisabled = Boolean(occupiedBy);
                                            const tooltip = occupiedBy
                                              ? `Other card ("${occupiedBy}") is set on this number. First re-position that.`
                                              : undefined;
                                            return (
                                              <li
                                                key={num}
                                                role="option"
                                                aria-selected={isSelected}
                                                aria-disabled={isDisabled}
                                                title={tooltip}
                                                className="relative group"
                                              >
                                                <button
                                                  type="button"
                                                  disabled={isDisabled}
                                                  onClick={() => {
                                                    if (isDisabled) return;
                                                    updateModalStory("heroNumber", num);
                                                    setIsHeroNumberDropdownOpen(false);
                                                  }}
                                                  className={`w-full px-3 py-2 text-left text-xs font-mono flex items-center justify-between gap-2 transition ${
                                                    isDisabled
                                                      ? "text-slate-500/60 bg-[#080b11]/40 cursor-not-allowed opacity-60"
                                                      : isSelected
                                                      ? "bg-blue-600/20 text-blue-300 font-semibold cursor-pointer"
                                                      : "text-slate-200 hover:bg-slate-800 cursor-pointer"
                                                  }`}
                                                >
                                                  <span>{num}</span>
                                                  {isDisabled ? (
                                                    <span className="text-[10px] font-sans text-amber-400/70 truncate">
                                                      In use
                                                    </span>
                                                  ) : isSelected ? (
                                                    <span className="text-[10px] font-sans text-blue-400">
                                                      Current
                                                    </span>
                                                  ) : null}
                                                </button>
                                              </li>
                                            );
                                          })}
                                        </ul>
                                      </>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                                Hero badge label
                              </label>
                              <input
                                type="text"
                                value={modalStory.heroBadge || "Featured story"}
                                onChange={(e) => updateModalStory("heroBadge", e.target.value)}
                                placeholder="Featured story"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                                Hero CTA button text
                              </label>
                              <input
                                type="text"
                                value={modalStory.heroCtaText || "Read full story"}
                                onChange={(e) => updateModalStory("heroCtaText", e.target.value)}
                                placeholder="Read full story"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Blog Content in HTML */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                            4. Full Article Blog Content (HTML)
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Write HTML content rendered on: <code className="text-slate-300 font-mono">/stories/{modalStory.slug}</code>
                          </p>
                        </div>

                        {/* Write vs Preview Tabs */}
                        <div className="flex items-center gap-1 bg-[#080b11] p-1 rounded-lg border border-white/10 self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => setModalMarkdownTab("write")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalMarkdownTab === "write"
                                ? "bg-slate-800 text-white shadow-sm"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            HTML Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalMarkdownTab("preview")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalMarkdownTab === "preview"
                                ? "bg-slate-800 text-white shadow-sm"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            Live preview
                          </button>
                        </div>
                      </div>

                      {modalMarkdownTab === "write" ? (
                        <div className="space-y-2">
                          {/* HTML Toolbar */}
                          <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-[#080b11] border border-white/5 text-xs text-slate-400">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-1 select-none">
                              HTML:
                            </span>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<h2>", "</h2>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 2"
                            >
                              &lt;h2&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<h3>", "</h3>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 3"
                            >
                              &lt;h3&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<p>", "</p>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Paragraph"
                            >
                              &lt;p&gt;
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<strong>", "</strong>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-bold cursor-pointer"
                              title="Bold"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<em>", "</em>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition italic cursor-pointer"
                              title="Italic"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<blockquote>\n  <p>", "</p>\n</blockquote>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Blockquote"
                            >
                              &ldquo; Quote
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<ul>\n  <li>", "</li>\n</ul>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Bullet List"
                            >
                              &bull; List
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown('<a href="https://" target="_blank" rel="noreferrer">', "</a>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Link"
                            >
                              Link
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalMarkdown("<pre><code>", "</code></pre>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-mono cursor-pointer"
                              title="Code Block"
                            >
                              &lt;/&gt;
                            </button>
                          </div>

                          <textarea
                            id="modal-story-markdown-editor"
                            rows={14}
                            value={modalStory.content || ""}
                            onChange={(e) => updateModalStory("content", e.target.value)}
                            placeholder="<h2>Story Overview</h2>&#10;<p>Write your article in HTML here...</p>"
                            className="w-full px-3.5 py-3 rounded-lg bg-[#080b11] border border-white/10 text-white font-mono text-xs leading-relaxed placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                      ) : (
                        <div
                          className="p-5 rounded-lg bg-[#080b11] border border-white/5 min-h-[300px] max-h-[460px] overflow-y-auto text-xs leading-relaxed text-slate-300 prose prose-invert prose-blue max-w-none story-content"
                          dangerouslySetInnerHTML={{ __html: renderedModalMarkdown }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Modal Sticky Footer */}
                  <div className="p-4 sm:p-5 border-t border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky bottom-0 z-20">
                    <div className="flex items-center gap-3">
                      {modalStory.slug && (
                        <Link
                          href={`/stories/${modalStory.slug}`}
                          target="_blank"
                          className="text-xs text-slate-400 hover:text-white transition flex items-center gap-1"
                        >
                          <span>Preview live page</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </Link>
                      )}

                      {modalStoryIdx !== null && (
                        <button
                          type="button"
                          onClick={() => handleDeleteStoryWithConfirm(modalStoryIdx)}
                          className="text-xs text-slate-400 hover:text-red-400 transition cursor-pointer"
                        >
                          Delete story
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={closeStoryModal}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveModalStory}
                        disabled={isSavingStories}
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 font-semibold text-xs tracking-wide transition  disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        {isSavingStories ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save story</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* SECTION 2: TRENDING GAMES MANAGER (LIST & MODAL) */}
        {/* =================================================================== */}
        {activeSubView === "items" && activeSection === "games" && (
          <div className="space-y-5">
            {/* Top Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Admin</span>
              </Link>
              <span className="text-slate-600">&gt;</span>
              <span>Content</span>
              <span className="text-slate-600">&gt;</span>
              <span className="text-white font-semibold">Trending Games</span>
            </nav>

            {/* Card 1 — Header Card */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-white tracking-tight">Trending Games</h1>
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                    {games.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Manage the homepage Trending Games carousel, poster artwork, and dedicated game hubs.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleSaveGames}
                  disabled={isSavingGames}
                  className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isSavingGames ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save order</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={openAddGameModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add game</span>
                </button>
              </div>
            </div>

            {/* Card 2 — Status / Category Filter Strip */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all" as const, label: "All", count: games.length },
                  { key: "active" as const, label: "Active", count: activeGamesCount },
                  { key: "inactive" as const, label: "Inactive", count: inactiveGamesCount },
                  { key: "featured" as const, label: "Featured", count: featuredGamesCount },
                  { key: "standard" as const, label: "Standard", count: standardGamesCount },
                ].map((tab) => {
                  const isActiveTab = gameFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setGameFilter(tab.key);
                        setGamePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                        isActiveTab
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                          : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card 3 — Search & Export Toolbar */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
                <select
                  value={gameSearchColumn}
                  onChange={(e) => {
                    setGameSearchColumn(e.target.value as "all" | "title" | "category" | "slug");
                    setGamePage(1);
                  }}
                  aria-label="Select search column"
                  className="bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#3b82f6] transition cursor-pointer"
                >
                  <option value="all">Select Search Column...</option>
                  <option value="title">Title</option>
                  <option value="category">Genre / Category</option>
                  <option value="slug">Slug</option>
                </select>

                <div className="relative flex-1">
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
                    value={gameSearchQuery}
                    onChange={(e) => {
                      setGameSearchQuery(e.target.value);
                      setGamePage(1);
                    }}
                    placeholder={
                      gameSearchColumn === "all"
                        ? "Search games by title, genre, or slug..."
                        : `Search by ${gameSearchColumn}...`
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportGamesCsv}
                className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>

            {/* Card 4 — Data Table Card */}
            {isLoadingGames ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                Loading trending games...
              </div>
            ) : filteredGames.length === 0 ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                <p className="text-sm text-slate-200 font-semibold">No trending games found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {gameSearchQuery
                    ? `No game matches "${gameSearchQuery}". Try another search.`
                    : "No games in this filter category."}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {gameSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setGameSearchQuery("")}
                      className="px-3 py-1.5 rounded-lg bg-[#161e30] border border-[#253349] text-white text-xs hover:bg-[#253349] cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddGameModal}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    + Add new game
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                  <div className="col-span-5">Game</div>
                  <div className="col-span-3">Genre</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-1 text-center">Featured</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="divide-y divide-[#1e293b]">
                  {paginatedGames.map((game, pageIdx) => {
                    const originalIdx = games.findIndex((g) => g.id === game.id);
                    const rowKey = game.id || String(originalIdx);
                    const isMenuOpen = openMenuKey === `game-${rowKey}`;
                    const openUpward = paginatedGames.length > 2 && pageIdx >= paginatedGames.length - 2;
                    const isGameActive = game.isActive !== false;

                    return (
                      <div
                        key={rowKey}
                        className={`px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors ${
                          !isGameActive ? "opacity-65" : ""
                        }`}
                      >
                        {/* Game Info */}
                        <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                          <div
                            onClick={() => openEditGameModal(originalIdx)}
                            className="relative w-11 h-14 rounded-lg overflow-hidden bg-[#111827] border border-[#1e293b] flex-shrink-0 cursor-pointer group"
                            title="Click to edit game"
                          >
                            {game.imageUrl ? (
                              <Image
                                src={game.imageUrl}
                                alt={game.title}
                                fill
                                sizes="44px"
                                className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-mono">
                                GX
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-slate-500">
                                #{String(originalIdx + 1).padStart(2, "0")}
                              </span>
                              <h3
                                onClick={() => openEditGameModal(originalIdx)}
                                className="text-sm font-bold text-slate-100 hover:text-white transition cursor-pointer truncate"
                                title={game.title}
                              >
                                {game.title || "Untitled Game"}
                              </h3>
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                              /games/{game.slug}
                            </p>
                          </div>
                        </div>

                        {/* Genre */}
                        <div className="md:col-span-3 flex items-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349] truncate">
                            {game.category || "Action / Adventure"}
                          </span>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-2 flex items-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                              isGameActive
                                ? "bg-[#161e30] text-white border-[#3b82f6]"
                                : "bg-[#0e131f] text-slate-500 border-[#1e293b]"
                            }`}
                          >
                            {isGameActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        {/* Featured Boolean Toggle */}
                        <div className="md:col-span-1 flex items-center md:justify-center">
                          <button
                            type="button"
                            onClick={() => handleToggleFeaturedDirect(originalIdx)}
                            title={game.isFeatured ? "Remove featured status" : "Make featured"}
                            className={`w-6 h-6 rounded-md flex items-center justify-center transition cursor-pointer ${
                              game.isFeatured
                                ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40"
                                : "bg-[#111827] border border-[#253349] text-slate-500 hover:border-[#3b82f6]"
                            }`}
                          >
                            <svg className="w-3.5 h-3.5" fill={game.isFeatured ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                          </button>
                        </div>

                        {/* Actions (3-dot icon menu) */}
                        <div className="md:col-span-1 flex items-center justify-end relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuKey(isMenuOpen ? null : `game-${rowKey}`);
                            }}
                            aria-label="Game actions"
                            title="Actions"
                            className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <circle cx="12" cy="5" r="1.75" />
                              <circle cx="12" cy="12" r="1.75" />
                              <circle cx="12" cy="19" r="1.75" />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 ${
                                openUpward ? "bottom-10" : "top-10"
                              } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  openEditGameModal(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <span>Edit game</span>
                              </button>

                              <Link
                                href={`/games/${game.slug}`}
                                target="_blank"
                                onClick={() => setOpenMenuKey(null)}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                <span>View hub</span>
                              </Link>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleToggleGameActive(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>{isGameActive ? "Deactivate" : "Activate"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleToggleFeaturedDirect(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                </svg>
                                <span>{game.isFeatured ? "Unfeature" : "Mark featured"}</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === 0}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveGame(originalIdx, "up");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                                <span>Move earlier</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === games.length - 1}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveGame(originalIdx, "down");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                                <span>Move later</span>
                              </button>

                              <div className="my-1 border-t border-[#1e293b]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleDeleteGameWithConfirm(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete game</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {renderTablePagination(safeGamePage, totalGamePages, filteredGames.length, gamesPerPage, setGamePage, "games")}
              </div>
            )}

            {/* EDIT & ADD GAME MODAL */}
            {isGameModalOpen && modalGame && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeGameModal();
                }}
              >
                <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#0e131f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Modal Sticky Header */}
                  <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs flex-shrink-0">
                        GX
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                            {modalGameIdx === null ? "Add new trending game" : "Edit game details"}
                          </h3>
                          {modalGame.isFeatured && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-slate-800 text-slate-200 border border-slate-700">
                              Featured in carousel
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {modalGame.title || "Untitled"} &bull; /games/{modalGame.slug}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={closeGameModal}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer text-lg leading-none"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Modal Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin">
                    {/* General Fields */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                          General Game Information
                        </h4>
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={modalGame.isFeatured}
                            onChange={toggleModalGameFeatured}
                            className="rounded border-white/20 bg-[#080b11] text-slate-300 focus:ring-slate-500 w-4 h-4 cursor-pointer"
                          />
                          <span className="text-xs font-medium text-slate-300">Featured in Carousel</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Game Title</label>
                          <input
                            type="text"
                            value={modalGame.title}
                            onChange={(e) => updateModalGame("title", e.target.value)}
                            placeholder="e.g. GTA VI"
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-medium text-slate-400">Category / Genre</label>
                            <button
                              type="button"
                              onClick={() => {
                                closeGameModal();
                                navigateToSection("games", "categories");
                              }}
                              className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                            >
                              + Manage
                            </button>
                          </div>
                          <select
                            value={modalGame.category || ""}
                            onChange={(e) => updateModalGame("category", e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs focus:outline-none focus:border-slate-500 transition cursor-pointer"
                          >
                            {getSectionCategories("games").map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                            {modalGame.category &&
                              !getSectionCategories("games").some(
                                (c) => c.name.toLowerCase() === (modalGame.category || "").toLowerCase()
                              ) && <option value={modalGame.category}>{modalGame.category}</option>}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">URL Slug</label>
                        <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                          <span className="px-3 text-xs text-slate-500 font-mono select-none">/games/</span>
                          <input
                            type="text"
                            value={modalGame.slug || ""}
                            onChange={(e) => handleModalGameSlugChange(e.target.value)}
                            placeholder="gta-vi"
                            className="w-full py-2.5 pr-3 bg-transparent text-white font-mono text-xs placeholder-slate-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Overview / Tagline</label>
                        <textarea
                          rows={2}
                          value={modalGame.description || ""}
                          onChange={(e) => updateModalGame("description", e.target.value)}
                          placeholder="Brief overview of this title on the homepage carousel..."
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>
                    </div>

                    {/* Poster Artwork */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Vertical Poster Artwork (3:4 ratio)
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                        <div className="sm:col-span-3">
                          <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                            {modalGame.imageUrl ? (
                              <Image
                                src={modalGame.imageUrl}
                                alt="Poster Preview"
                                fill
                                sizes="160px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 font-mono">
                                No Poster
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-9 space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1.5">Poster Image URL</label>
                            <input
                              type="text"
                              value={modalGame.imageUrl || ""}
                              onChange={(e) => updateModalGame("imageUrl", e.target.value)}
                              placeholder="/images/games/gta-vi.jpg"
                              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={modalGameFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleModalGameImageUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openMediaPicker("Game Poster Image", (url) =>
                                  updateModalGame("imageUrl", url)
                                )
                              }
                              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                            >
                              <span>Choose from Media Library</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => modalGameFileInputRef.current?.click()}
                              disabled={isUploading}
                              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{isUploading ? "Uploading..." : "Upload poster image"}</span>
                            </button>
                            <p className="text-[11px] text-slate-400 mt-2">
                              Recommended size: <span className="text-slate-200 font-mono">900 &times; 1200 px</span> (3:4 vertical poster, JPG/PNG/WebP).
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Game Hub Content (HTML) */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                            Dedicated Game Hub Content (HTML)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Write HTML content rendered when visitors click this game to read reviews and intelligence.
                          </p>
                        </div>

                        <div className="flex items-center gap-1 p-1 bg-[#080b11] rounded-lg border border-white/5">
                          <button
                            type="button"
                            onClick={() => setModalGameMarkdownTab("write")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalGameMarkdownTab === "write"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            HTML Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalGameMarkdownTab("preview")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalGameMarkdownTab === "preview"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            Live preview
                          </button>
                        </div>
                      </div>

                      {modalGameMarkdownTab === "write" ? (
                        <div className="space-y-2">
                          {/* HTML formatting toolbar */}
                          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-[#080b11] border border-white/5 text-xs text-slate-400">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-1 select-none">
                              HTML:
                            </span>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<h2>", "</h2>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 2"
                            >
                              &lt;h2&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<h3>", "</h3>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 3"
                            >
                              &lt;h3&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<p>", "</p>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Paragraph"
                            >
                              &lt;p&gt;
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<strong>", "</strong>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-bold cursor-pointer"
                              title="Bold"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<em>", "</em>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition italic cursor-pointer"
                              title="Italic"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<blockquote>\n  <p>", "</p>\n</blockquote>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Blockquote"
                            >
                              &ldquo; Quote
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<ul>\n  <li>", "</li>\n</ul>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Bullet List"
                            >
                              &bull; List
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown('<a href="https://" target="_blank" rel="noreferrer">', "</a>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Link"
                            >
                              Link
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalGameMarkdown("<pre><code>", "</code></pre>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-mono cursor-pointer"
                              title="Code Block"
                            >
                              &lt;/&gt;
                            </button>
                          </div>

                          <textarea
                            id="modal-game-markdown-editor"
                            rows={14}
                            value={modalGame.content || ""}
                            onChange={(e) => updateModalGame("content", e.target.value)}
                            placeholder="<h2>Game Overview</h2>&#10;<p>Write your game intelligence and reviews in HTML here...</p>"
                            className="w-full px-3.5 py-3 rounded-lg bg-[#080b11] border border-white/10 text-white font-mono text-xs leading-relaxed placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                      ) : (
                        <div
                          className="p-5 rounded-lg bg-[#080b11] border border-white/5 min-h-[300px] max-h-[460px] overflow-y-auto text-xs leading-relaxed text-slate-300 prose prose-invert prose-blue max-w-none story-content"
                          dangerouslySetInnerHTML={{ __html: renderedModalGameMarkdown }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Modal Sticky Footer */}
                  <div className="p-4 sm:p-5 border-t border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                      {modalGame.slug && (
                        <Link
                          href={`/games/${modalGame.slug}`}
                          target="_blank"
                          className="text-xs text-slate-400 hover:text-white transition flex items-center gap-1"
                        >
                          <span>Preview live page</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </Link>
                      )}

                      {modalGameIdx !== null && (
                        <button
                          type="button"
                          onClick={() => handleDeleteGameWithConfirm(modalGameIdx)}
                          className="text-xs text-slate-400 hover:text-red-400 transition cursor-pointer"
                        >
                          Delete game
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={closeGameModal}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveModalGame}
                        disabled={isSavingGames}
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 font-semibold text-xs tracking-wide transition  disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        {isSavingGames ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save game</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* SECTION 3: DEEP INDUSTRY ANALYSIS MANAGER (LIST & MODAL) */}
        {/* =================================================================== */}
        {activeSubView === "items" && activeSection === "analysis" && (
          <div className="space-y-5">
            {/* Top Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Admin</span>
              </Link>
              <span className="text-slate-600">&gt;</span>
              <span>Content</span>
              <span className="text-slate-600">&gt;</span>
              <span className="text-white font-semibold">Deep Industry Analysis</span>
            </nav>

            {/* Card 1 — Header Card */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-white tracking-tight">Deep Industry Analysis</h1>
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                    {articles.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Manage the Deep Industry Analysis feed, widescreen banners, and in-depth market reports.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleSaveArticles}
                  disabled={isSavingArticles}
                  className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isSavingArticles ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save order</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={openAddArticleModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add report</span>
                </button>
              </div>
            </div>

            {/* Card 2 — Status / Category Filter Strip */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all", label: "All", count: articles.length },
                  { key: "active", label: "Active", count: activeArticlesCount },
                  { key: "inactive", label: "Inactive", count: inactiveArticlesCount },
                  {
                    key: "Market Report",
                    label: "Market Reports",
                    count: articles.filter((a) => a.category?.toLowerCase() === "market report").length,
                  },
                  {
                    key: "Business Insight",
                    label: "Business Insights",
                    count: articles.filter((a) => a.category?.toLowerCase() === "business insight").length,
                  },
                  {
                    key: "Developer Interview",
                    label: "Interviews",
                    count: articles.filter((a) => a.category?.toLowerCase() === "developer interview").length,
                  },
                ].map((tab) => {
                  const isActiveTab = articleFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setArticleFilter(tab.key);
                        setArticlePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                        isActiveTab
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                          : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card 3 — Search & Export Toolbar */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
                <select
                  value={articleSearchColumn}
                  onChange={(e) => {
                    setArticleSearchColumn(e.target.value as "all" | "title" | "category" | "slug");
                    setArticlePage(1);
                  }}
                  aria-label="Select search column"
                  className="bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#3b82f6] transition cursor-pointer"
                >
                  <option value="all">Select Search Column...</option>
                  <option value="title">Title</option>
                  <option value="category">Category</option>
                  <option value="slug">Slug</option>
                </select>

                <div className="relative flex-1">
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
                    value={articleSearchQuery}
                    onChange={(e) => {
                      setArticleSearchQuery(e.target.value);
                      setArticlePage(1);
                    }}
                    placeholder={
                      articleSearchColumn === "all"
                        ? "Search reports by headline, category, or slug..."
                        : `Search by ${articleSearchColumn}...`
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportArticlesCsv}
                className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>

            {/* Card 4 — Data Table Card */}
            {isLoadingArticles ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                Loading industry analysis reports...
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                <p className="text-sm text-slate-200 font-semibold">No analysis reports found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {articleSearchQuery
                    ? `No report matches "${articleSearchQuery}". Try another search.`
                    : "No reports in this filter category."}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {articleSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setArticleSearchQuery("")}
                      className="px-3 py-1.5 rounded-lg bg-[#161e30] border border-[#253349] text-white text-xs hover:bg-[#253349] cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddArticleModal}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    + Add new report
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                  <div className="col-span-5">Report</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-2">Published</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="divide-y divide-[#1e293b]">
                  {paginatedArticles.map((article, pageIdx) => {
                    const originalIdx = articles.findIndex((a) => a.id === article.id);
                    const rowKey = article.id || String(originalIdx);
                    const isMenuOpen = openMenuKey === `analysis-${rowKey}`;
                    const openUpward = paginatedArticles.length > 2 && pageIdx >= paginatedArticles.length - 2;
                    const isArticleActive = article.isActive !== false;

                    return (
                      <div
                        key={rowKey}
                        className={`px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors ${
                          !isArticleActive ? "opacity-65" : ""
                        }`}
                      >
                        {/* Report Info */}
                        <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                          <div
                            onClick={() => openEditArticleModal(originalIdx)}
                            className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#111827] border border-[#1e293b] flex-shrink-0 cursor-pointer group"
                            title="Click to edit report"
                          >
                            {article.imageUrl ? (
                              <Image
                                src={article.imageUrl}
                                alt={article.title}
                                fill
                                sizes="56px"
                                className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-mono">
                                GX
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-slate-400">
                                #{article.number || String(originalIdx + 1).padStart(2, "0")}
                              </span>
                              <h3
                                onClick={() => openEditArticleModal(originalIdx)}
                                className="text-sm font-bold text-slate-100 hover:text-white transition cursor-pointer truncate"
                                title={article.title}
                              >
                                {article.title || "Untitled Report"}
                              </h3>
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                              /analysis/{article.slug}
                            </p>
                          </div>
                        </div>

                        {/* Category */}
                        <div className="md:col-span-2 flex items-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349] truncate">
                            {article.category || "Market Report"}
                          </span>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-2 flex items-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                              isArticleActive
                                ? "bg-[#161e30] text-white border-[#3b82f6]"
                                : "bg-[#0e131f] text-slate-500 border-[#1e293b]"
                            }`}
                          >
                            {isArticleActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        {/* Published */}
                        <div className="md:col-span-2 text-xs text-slate-400 tabular-nums">
                          <div className="truncate">{article.date || "May 2026"}</div>
                          <div className="text-[11px] text-slate-500 truncate">{article.readTime || "5 min read"}</div>
                        </div>

                        {/* Actions (3-dot icon menu) */}
                        <div className="md:col-span-1 flex items-center justify-end relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuKey(isMenuOpen ? null : `analysis-${rowKey}`);
                            }}
                            aria-label="Report actions"
                            title="Actions"
                            className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <circle cx="12" cy="5" r="1.75" />
                              <circle cx="12" cy="12" r="1.75" />
                              <circle cx="12" cy="19" r="1.75" />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 ${
                                openUpward ? "bottom-10" : "top-10"
                              } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  openEditArticleModal(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <span>Edit report</span>
                              </button>

                              <Link
                                href={`/analysis/${article.slug}`}
                                target="_blank"
                                onClick={() => setOpenMenuKey(null)}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                <span>View live</span>
                              </Link>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleToggleArticleActive(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>{isArticleActive ? "Deactivate" : "Activate"}</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === 0}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveArticle(originalIdx, "up");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                                <span>Move up</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === articles.length - 1}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveArticle(originalIdx, "down");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                                <span>Move down</span>
                              </button>

                              <div className="my-1 border-t border-[#1e293b]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleDeleteArticleWithConfirm(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete report</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {renderTablePagination(safeArticlePage, totalArticlePages, filteredArticles.length, articlesPerPage, setArticlePage, "reports")}
              </div>
            )}

            {/* EDIT & ADD ARTICLE MODAL */}
            {isArticleModalOpen && modalArticle && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeArticleModal();
                }}
              >
                <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#0e131f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Modal Sticky Header */}
                  <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs flex-shrink-0">
                        #{modalArticle.number || "01"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                          {modalArticleIdx === null ? "Add new industry report" : "Edit industry analysis report"}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {modalArticle.title || "Untitled"} &bull; /analysis/{modalArticle.slug}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={closeArticleModal}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer text-lg leading-none"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Modal Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin">
                    {/* General Fields */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Report Overview
                      </h4>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Headline / Title</label>
                        <input
                          type="text"
                          value={modalArticle.title}
                          onChange={(e) => updateModalArticle("title", e.target.value)}
                          placeholder="e.g. Why Ubisoft Keeps Losing Players"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-medium text-slate-400">Category</label>
                            <button
                              type="button"
                              onClick={() => {
                                closeArticleModal();
                                navigateToSection("analysis", "categories");
                              }}
                              className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                            >
                              + Manage
                            </button>
                          </div>
                          <select
                            value={modalArticle.category || ""}
                            onChange={(e) => updateModalArticle("category", e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs focus:outline-none focus:border-slate-500 transition cursor-pointer"
                          >
                            {getSectionCategories("analysis").map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                            {modalArticle.category &&
                              !getSectionCategories("analysis").some(
                                (c) => c.name.toLowerCase() === modalArticle.category.toLowerCase()
                              ) && <option value={modalArticle.category}>{modalArticle.category}</option>}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Date</label>
                          <input
                            type="date"
                            value={toDateInputValue(modalArticle.date)}
                            onChange={(e) =>
                              updateModalArticle("date", e.target.value ? formatFromDateInput(e.target.value) : "")
                            }
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs [color-scheme:dark] focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Read Time</label>
                          <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                            <input
                              type="number"
                              min={1}
                              max={120}
                              value={getReadTimeMinutes(modalArticle.readTime)}
                              onChange={(e) => {
                                const mins = Math.max(1, parseInt(e.target.value || "1", 10) || 1);
                                updateModalArticle("readTime", `${mins} min read`);
                              }}
                              className="w-full px-3.5 py-2.5 bg-transparent text-white text-xs tabular-nums focus:outline-none"
                            />
                            <span className="px-3 py-2.5 text-xs text-slate-400 border-l border-white/10 bg-[#0e1322] whitespace-nowrap select-none">
                              min read
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">URL Slug</label>
                        <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                          <span className="px-3 text-xs text-slate-500 font-mono select-none">/analysis/</span>
                          <input
                            type="text"
                            value={modalArticle.slug || ""}
                            onChange={(e) => handleModalArticleSlugChange(e.target.value)}
                            placeholder="why-ubisoft-keeps-losing-players"
                            className="w-full py-2.5 pr-3 bg-transparent text-white font-mono text-xs placeholder-slate-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Executive Synopsis</label>
                        <textarea
                          rows={2}
                          value={modalArticle.description || ""}
                          onChange={(e) => updateModalArticle("description", e.target.value)}
                          placeholder="Brief executive synopsis of the market trends or engineering breakthrough..."
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>
                    </div>

                    {/* Widescreen Banner Artwork */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Widescreen Banner Artwork
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                        <div className="sm:col-span-4">
                          <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                            {modalArticle.imageUrl ? (
                              <Image
                                src={modalArticle.imageUrl}
                                alt="Banner Preview"
                                fill
                                sizes="200px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 font-mono">
                                No Banner
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-8 space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1.5">Banner Image URL</label>
                            <input
                              type="text"
                              value={modalArticle.imageUrl || ""}
                              onChange={(e) => updateModalArticle("imageUrl", e.target.value)}
                              placeholder="/images/industry/ubisoft.jpg"
                              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={modalArticleFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleModalArticleImageUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openMediaPicker("Analysis Banner Image", (url) =>
                                  updateModalArticle("imageUrl", url)
                                )
                              }
                              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                            >
                              <span>Choose from Media Library</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => modalArticleFileInputRef.current?.click()}
                              disabled={isUploading}
                              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{isUploading ? "Uploading..." : "Upload banner image"}</span>
                            </button>
                            <p className="text-[11px] text-slate-400 mt-2">
                              Recommended size: <span className="text-slate-200 font-mono">1200 &times; 675 px</span> (16:9 widescreen, JPG/PNG/WebP).
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* HTML Report Content */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                            In-Depth Report Content (HTML)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Write HTML content rendered on the industry report page.
                          </p>
                        </div>

                        <div className="flex items-center gap-1 p-1 bg-[#080b11] rounded-lg border border-white/5">
                          <button
                            type="button"
                            onClick={() => setModalArticleMarkdownTab("write")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalArticleMarkdownTab === "write"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            HTML Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalArticleMarkdownTab("preview")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalArticleMarkdownTab === "preview"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            Live preview
                          </button>
                        </div>
                      </div>

                      {modalArticleMarkdownTab === "write" ? (
                        <div className="space-y-2">
                          {/* HTML formatting toolbar */}
                          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-[#080b11] border border-white/5 text-xs text-slate-400">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-1 select-none">
                              HTML:
                            </span>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<h2>", "</h2>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 2"
                            >
                              &lt;h2&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<h3>", "</h3>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 3"
                            >
                              &lt;h3&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<p>", "</p>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Paragraph"
                            >
                              &lt;p&gt;
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<strong>", "</strong>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-bold cursor-pointer"
                              title="Bold"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<em>", "</em>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition italic cursor-pointer"
                              title="Italic"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<blockquote>\n  <p>", "</p>\n</blockquote>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Blockquote"
                            >
                              &ldquo; Quote
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<ul>\n  <li>", "</li>\n</ul>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Bullet List"
                            >
                              &bull; List
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown('<a href="https://" target="_blank" rel="noreferrer">', "</a>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Link"
                            >
                              Link
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalArticleMarkdown("<pre><code>", "</code></pre>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-mono cursor-pointer"
                              title="Code Block"
                            >
                              &lt;/&gt;
                            </button>
                          </div>

                          <textarea
                            id="modal-article-markdown-editor"
                            rows={14}
                            value={modalArticle.content || ""}
                            onChange={(e) => updateModalArticle("content", e.target.value)}
                            placeholder="<h2>Executive Overview</h2>&#10;<p>Write your industry analysis in HTML here...</p>"
                            className="w-full px-3.5 py-3 rounded-lg bg-[#080b11] border border-white/10 text-white font-mono text-xs leading-relaxed placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                      ) : (
                        <div
                          className="p-5 rounded-lg bg-[#080b11] border border-white/5 min-h-[300px] max-h-[460px] overflow-y-auto text-xs leading-relaxed text-slate-300 prose prose-invert prose-blue max-w-none story-content"
                          dangerouslySetInnerHTML={{ __html: renderedModalArticleMarkdown }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Modal Sticky Footer */}
                  <div className="p-4 sm:p-5 border-t border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                      {modalArticle.slug && (
                        <Link
                          href={`/analysis/${modalArticle.slug}`}
                          target="_blank"
                          className="text-xs text-slate-400 hover:text-white transition flex items-center gap-1"
                        >
                          <span>Preview live page</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </Link>
                      )}

                      {modalArticleIdx !== null && (
                        <button
                          type="button"
                          onClick={() => handleDeleteArticleWithConfirm(modalArticleIdx)}
                          className="text-xs text-slate-400 hover:text-red-400 transition cursor-pointer"
                        >
                          Delete report
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={closeArticleModal}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveModalArticle}
                        disabled={isSavingArticles}
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 font-semibold text-xs tracking-wide transition  disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        {isSavingArticles ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save report</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* SECTION 4: HARDWARE & GEAR                                    */}
        {/* ============================================================= */}
        {activeSubView === "items" && activeSection === "hardware" && (
          <div className="space-y-5">
            {/* Top Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Admin</span>
              </Link>
              <span className="text-slate-600">&gt;</span>
              <span>Content</span>
              <span className="text-slate-600">&gt;</span>
              <span className="text-white font-semibold">Hardware &amp; Gear</span>
            </nav>

            {/* Card 1 — Header Card */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-white tracking-tight">Hardware &amp; Gear</h1>
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                    {hardware.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Manage gaming hardware breakdowns, benchmarks, specs, and detailed architecture reviews.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleSaveHardware}
                  disabled={isSavingHardware}
                  className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isSavingHardware ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save order</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={openAddHardwareModal}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add hardware item</span>
                </button>
              </div>
            </div>

            {/* Card 2 — Status / Category Filter Strip */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all", label: "All", count: hardware.length },
                  { key: "featured", label: "Featured", count: featuredHardwareCount },
                  {
                    key: "GPUs & CPUs",
                    label: "GPUs & CPUs",
                    count: hardware.filter((h) => h.category === "GPUs & CPUs").length,
                  },
                  {
                    key: "Consoles",
                    label: "Consoles",
                    count: hardware.filter((h) => h.category === "Consoles").length,
                  },
                  {
                    key: "Handhelds",
                    label: "Handhelds",
                    count: hardware.filter((h) => h.category === "Handhelds").length,
                  },
                  {
                    key: "Peripherals & Monitors",
                    label: "Peripherals",
                    count: hardware.filter((h) => h.category === "Peripherals & Monitors").length,
                  },
                ].map((tab) => {
                  const isActiveTab = hardwareFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setHardwareFilter(tab.key);
                        setHardwarePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                        isActiveTab
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                          : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card 3 — Search & Export Toolbar */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
                <select
                  value={hardwareSearchColumn}
                  onChange={(e) => {
                    setHardwareSearchColumn(e.target.value as "all" | "title" | "category" | "specs");
                    setHardwarePage(1);
                  }}
                  aria-label="Select search column"
                  className="bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#3b82f6] transition cursor-pointer"
                >
                  <option value="all">Select Search Column...</option>
                  <option value="title">Title</option>
                  <option value="category">Category</option>
                  <option value="specs">Specs</option>
                </select>

                <div className="relative flex-1">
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
                    value={hardwareSearchQuery}
                    onChange={(e) => {
                      setHardwareSearchQuery(e.target.value);
                      setHardwarePage(1);
                    }}
                    placeholder={
                      hardwareSearchColumn === "all"
                        ? "Search hardware by title, category, or specs..."
                        : `Search by ${hardwareSearchColumn}...`
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportHardwareCsv}
                className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>

            {/* Card 4 — Data Table Card */}
            {isLoadingHardware ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                Loading hardware catalog...
              </div>
            ) : filteredHardware.length === 0 ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                <p className="text-sm text-slate-200 font-semibold">No hardware items found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {hardwareSearchQuery
                    ? `No hardware matches "${hardwareSearchQuery}". Try another search.`
                    : "No hardware in this filter category."}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  {hardwareSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setHardwareSearchQuery("")}
                      className="px-3 py-1.5 rounded-lg bg-[#161e30] border border-[#253349] text-white text-xs hover:bg-[#253349] cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddHardwareModal}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                  >
                    + Add hardware item
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                  <div className="col-span-5">Hardware</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Specs &amp; Rating</div>
                  <div className="col-span-1 text-center">Featured</div>
                  <div className="col-span-1">Published</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="divide-y divide-[#1e293b]">
                  {paginatedHardware.map((item, pageIdx) => {
                    const originalIdx = hardware.findIndex((h) => h.id === item.id);
                    const rowKey = item.id || String(originalIdx);
                    const isMenuOpen = openMenuKey === `hardware-${rowKey}`;
                    const openUpward = paginatedHardware.length > 2 && pageIdx >= paginatedHardware.length - 2;

                    return (
                      <div
                        key={rowKey}
                        className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors"
                      >
                        {/* Hardware Info */}
                        <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                          <div
                            onClick={() => openEditHardwareModal(originalIdx)}
                            className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#111827] border border-[#1e293b] flex-shrink-0 cursor-pointer group"
                            title="Click to edit hardware"
                          >
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.title}
                                fill
                                sizes="56px"
                                className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 font-mono">
                                HW
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-slate-500">
                                #{String(originalIdx + 1).padStart(2, "0")}
                              </span>
                              <h3
                                onClick={() => openEditHardwareModal(originalIdx)}
                                className="text-sm font-bold text-slate-100 hover:text-white transition cursor-pointer truncate"
                                title={item.title}
                              >
                                {item.title || "Untitled Hardware"}
                              </h3>
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                              /hardware/{item.slug}
                            </p>
                          </div>
                        </div>

                        {/* Category */}
                        <div className="md:col-span-2 flex items-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349] truncate">
                            {item.category || "Hardware"}
                          </span>
                        </div>

                        {/* Specs & Rating */}
                        <div className="md:col-span-2 flex flex-wrap items-center gap-1.5">
                          {item.specsBadge && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#111827] text-slate-300 border border-[#253349] truncate max-w-[130px]">
                              {item.specsBadge}
                            </span>
                          )}
                          {item.rating && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-300 border border-blue-500/25 tabular-nums">
                              ★ {item.rating}
                            </span>
                          )}
                          {!item.specsBadge && !item.rating && (
                            <span className="text-xs text-slate-500">&mdash;</span>
                          )}
                        </div>

                        {/* Featured Boolean Toggle */}
                        <div className="md:col-span-1 flex items-center md:justify-center">
                          <button
                            type="button"
                            onClick={() =>
                              setHardware((prev) =>
                                prev.map((h, i) => (i === originalIdx ? { ...h, isFeatured: !h.isFeatured } : h))
                              )
                            }
                            title={item.isFeatured ? "Unfeature hardware" : "Mark featured"}
                            className={`w-6 h-6 rounded-md flex items-center justify-center transition cursor-pointer ${
                              item.isFeatured
                                ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40"
                                : "bg-[#111827] border border-[#253349] text-slate-500 hover:border-[#3b82f6]"
                            }`}
                          >
                            <svg className="w-3.5 h-3.5" fill={item.isFeatured ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                          </button>
                        </div>

                        {/* Published */}
                        <div className="md:col-span-1 text-xs text-slate-400 tabular-nums">
                          <div className="truncate">{item.date || "May 2026"}</div>
                          <div className="text-[11px] text-slate-500 truncate">{item.readTime || "5 min"}</div>
                        </div>

                        {/* Actions (3-dot icon menu) */}
                        <div className="md:col-span-1 flex items-center justify-end relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuKey(isMenuOpen ? null : `hardware-${rowKey}`);
                            }}
                            aria-label="Hardware actions"
                            title="Actions"
                            className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <circle cx="12" cy="5" r="1.75" />
                              <circle cx="12" cy="12" r="1.75" />
                              <circle cx="12" cy="19" r="1.75" />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 ${
                                openUpward ? "bottom-10" : "top-10"
                              } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  openEditHardwareModal(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                <span>Edit hardware</span>
                              </button>

                              <Link
                                href={`/hardware/${item.slug}`}
                                target="_blank"
                                onClick={() => setOpenMenuKey(null)}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                <span>View live</span>
                              </Link>

                              <button
                                type="button"
                                disabled={originalIdx === 0}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveHardware(originalIdx, "up");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                                <span>Move up</span>
                              </button>

                              <button
                                type="button"
                                disabled={originalIdx === hardware.length - 1}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleMoveHardware(originalIdx, "down");
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                                <span>Move down</span>
                              </button>

                              <div className="my-1 border-t border-[#1e293b]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleDeleteHardwareWithConfirm(originalIdx);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete item</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {renderTablePagination(safeHardwarePage, totalHardwarePages, filteredHardware.length, hardwarePerPage, setHardwarePage, "items")}
              </div>
            )}

            {/* EDIT & ADD HARDWARE MODAL */}
            {isHardwareModalOpen && modalHardware && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeHardwareModal();
                }}
              >
                <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#0e131f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Modal Sticky Header */}
                  <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs flex-shrink-0">
                        #{modalHardwareIdx !== null ? String(modalHardwareIdx + 1).padStart(2, "0") : "+"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                          {modalHardwareIdx === null ? "Add new hardware breakdown" : "Edit hardware item"}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">
                          {modalHardware.title || "Untitled"} &bull; /hardware/{modalHardware.slug}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={closeHardwareModal}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer text-lg leading-none"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Modal Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                    {/* Primary Info Box */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Hardware Specifications & Placement
                      </h4>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Hardware Title</label>
                        <input
                          type="text"
                          value={modalHardware.title || ""}
                          onChange={(e) => updateModalHardware("title", e.target.value)}
                          placeholder="e.g. GeForce RTX 5090 Blackwell Architectural Breakdown"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-medium text-slate-400">Category</label>
                            <button
                              type="button"
                              onClick={() => {
                                closeHardwareModal();
                                navigateToSection("hardware", "categories");
                              }}
                              className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                            >
                              + Manage
                            </button>
                          </div>
                          <select
                            value={modalHardware.category || "GPUs & CPUs"}
                            onChange={(e) => updateModalHardware("category", e.target.value as HardwareItem["category"])}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs focus:outline-none focus:border-slate-500 transition cursor-pointer"
                          >
                            {getSectionCategories("hardware").map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                            {modalHardware.category &&
                              !getSectionCategories("hardware").some(
                                (c) => c.name.toLowerCase() === modalHardware.category.toLowerCase()
                              ) && <option value={modalHardware.category}>{modalHardware.category}</option>}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Key Specs Badge</label>
                          <input
                            type="text"
                            value={modalHardware.specsBadge || ""}
                            onChange={(e) => updateModalHardware("specsBadge", e.target.value)}
                            placeholder="e.g. RTX 5090 • 32GB GDDR7 • 600W TGP"
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Rating / Score</label>
                          <input
                            type="text"
                            value={modalHardware.rating || ""}
                            onChange={(e) => updateModalHardware("rating", e.target.value)}
                            placeholder="e.g. 9.8 / 10"
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Publish Date</label>
                          <input
                            type="date"
                            value={toDateInputValue(modalHardware.date)}
                            onChange={(e) =>
                              updateModalHardware("date", e.target.value ? formatFromDateInput(e.target.value) : "")
                            }
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs [color-scheme:dark] focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-1.5">Read Time</label>
                          <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                            <input
                              type="number"
                              min={1}
                              max={120}
                              value={getReadTimeMinutes(modalHardware.readTime)}
                              onChange={(e) => {
                                const mins = Math.max(1, parseInt(e.target.value || "1", 10) || 1);
                                updateModalHardware("readTime", `${mins} min read`);
                              }}
                              className="w-full px-3.5 py-2.5 bg-transparent text-white text-xs tabular-nums focus:outline-none"
                            />
                            <span className="px-3 py-2.5 text-xs text-slate-400 border-l border-white/10 bg-[#0e1322] whitespace-nowrap select-none">
                              min read
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">URL Slug</label>
                        <div className="flex items-center rounded-lg bg-[#080b11] border border-white/10 overflow-hidden focus-within:border-slate-500 transition">
                          <span className="px-3 text-xs text-slate-500 font-mono select-none">/hardware/</span>
                          <input
                            type="text"
                            value={modalHardware.slug || ""}
                            onChange={(e) => handleModalHardwareSlugChange(e.target.value)}
                            placeholder="geforce-rtx-5090-blackwell-breakdown"
                            className="w-full py-2.5 pr-3 bg-transparent text-white font-mono text-xs placeholder-slate-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(modalHardware.isFeatured)}
                            onChange={(e) => updateModalHardware("isFeatured", e.target.checked)}
                            className="w-4 h-4 rounded bg-slate-900 border-white/20 text-slate-300 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                          />
                          <span className="text-xs text-slate-300 font-medium">
                            Feature this item as the primary showcase on the landing page
                          </span>
                        </label>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Hardware Summary</label>
                        <textarea
                          rows={2}
                          value={modalHardware.description || ""}
                          onChange={(e) => updateModalHardware("description", e.target.value)}
                          placeholder="Brief technical summary and benchmark verdict..."
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                        />
                      </div>
                    </div>

                    {/* Hardware Photography / Artwork */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Hardware Photography / Banner Artwork
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                        <div className="sm:col-span-4">
                          <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                            {modalHardware.imageUrl ? (
                              <Image
                                src={modalHardware.imageUrl}
                                alt="Hardware Preview"
                                fill
                                sizes="200px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 font-mono">
                                No Image
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-8 space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1.5">Hardware Image URL</label>
                            <input
                              type="text"
                              value={modalHardware.imageUrl || ""}
                              onChange={(e) => updateModalHardware("imageUrl", e.target.value)}
                              placeholder="/images/hardware/rtx-5090.jpg"
                              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b11] border border-white/10 text-white text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={modalHardwareFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleModalHardwareImageUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                openMediaPicker("Hardware Image", (url) =>
                                  updateModalHardware("imageUrl", url)
                                )
                              }
                              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                            >
                              <span>Choose from Media Library</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => modalHardwareFileInputRef.current?.click()}
                              disabled={isUploading}
                              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{isUploading ? "Uploading..." : "Upload hardware image"}</span>
                            </button>
                            <p className="text-[11px] text-slate-400 mt-2">
                              Recommended size: <span className="text-slate-200 font-mono">1200 &times; 675 px</span> (16:9 widescreen, JPG/PNG/WebP).
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* HTML In-Depth Technical Content */}
                    <div className="p-5 rounded-xl bg-[#0e131f] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                            In-Depth Technical Breakdown (HTML)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Write HTML content for benchmarks, architectural deep dives, and hardware verdicts.
                          </p>
                        </div>

                        <div className="flex items-center gap-1 p-1 bg-[#080b11] rounded-lg border border-white/5">
                          <button
                            type="button"
                            onClick={() => setModalHardwareMarkdownTab("write")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalHardwareMarkdownTab === "write"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            HTML Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalHardwareMarkdownTab("preview")}
                            className={`px-3 py-1 rounded text-xs font-medium transition cursor-pointer ${
                              modalHardwareMarkdownTab === "preview"
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            Live preview
                          </button>
                        </div>
                      </div>

                      {modalHardwareMarkdownTab === "write" ? (
                        <div className="space-y-2">
                          {/* HTML formatting toolbar */}
                          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-[#080b11] border border-white/5 text-xs text-slate-400">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-1 select-none">
                              HTML:
                            </span>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<h2>", "</h2>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 2"
                            >
                              &lt;h2&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<h3>", "</h3>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Heading 3"
                            >
                              &lt;h3&gt;
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<p>", "</p>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Paragraph"
                            >
                              &lt;p&gt;
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<strong>", "</strong>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-bold cursor-pointer"
                              title="Bold"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<em>", "</em>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition italic cursor-pointer"
                              title="Italic"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<blockquote>\n  <p>", "</p>\n</blockquote>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Blockquote"
                            >
                              &ldquo; Quote
                            </button>
                            <span className="text-slate-700">|</span>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<ul>\n  <li>", "</li>\n</ul>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Bullet List"
                            >
                              &bull; List
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown('<a href="https://" target="_blank" rel="noreferrer">', "</a>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition cursor-pointer"
                              title="Link"
                            >
                              Link
                            </button>
                            <button
                              type="button"
                              onClick={() => insertModalHardwareMarkdown("<pre><code>", "</code></pre>")}
                              className="px-2 py-1 rounded hover:bg-slate-800 hover:text-white transition font-mono cursor-pointer"
                              title="Code Block"
                            >
                              &lt;/&gt;
                            </button>
                          </div>

                          <textarea
                            id="modal-hardware-markdown-editor"
                            rows={14}
                            value={modalHardware.content || ""}
                            onChange={(e) => updateModalHardware("content", e.target.value)}
                            placeholder="<h2>Hardware Overview</h2>&#10;<p>Write comprehensive hardware specs and benchmark results in HTML...</p>"
                            className="w-full px-3.5 py-3 rounded-lg bg-[#080b11] border border-white/10 text-white font-mono text-xs leading-relaxed placeholder-slate-600 focus:outline-none focus:border-slate-500 transition"
                          />
                        </div>
                      ) : (
                        <div
                          className="p-5 rounded-lg bg-[#080b11] border border-white/5 min-h-[300px] max-h-[460px] overflow-y-auto text-xs leading-relaxed text-slate-300 prose prose-invert prose-blue max-w-none story-content"
                          dangerouslySetInnerHTML={{ __html: renderedModalHardwareMarkdown }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Modal Sticky Footer */}
                  <div className="p-4 sm:p-5 border-t border-white/10 flex items-center justify-between bg-[#0e1322]/95 backdrop-blur-sm sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                      {modalHardware.slug && (
                        <Link
                          href={`/hardware/${modalHardware.slug}`}
                          target="_blank"
                          className="text-xs text-slate-400 hover:text-white transition flex items-center gap-1"
                        >
                          <span>Preview live page</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </Link>
                      )}

                      {modalHardwareIdx !== null && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHardwareWithConfirm(modalHardwareIdx)}
                          className="text-xs text-slate-400 hover:text-red-400 transition cursor-pointer"
                        >
                          Delete item
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={closeHardwareModal}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveModalHardware}
                        disabled={isSavingHardware}
                        className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 font-semibold text-xs tracking-wide transition  disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        {isSavingHardware ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Save hardware item</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* SECTION 5: WRITER PITCHES & SUBMISSIONS                        */}
        {/* ============================================================= */}
        {activeSubView === "items" && activeSection === "pitches" && (
          <div className="space-y-5">
            {/* Top Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
              <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>Admin</span>
              </Link>
              <span className="text-slate-600">&gt;</span>
              <span>Editorial</span>
              <span className="text-slate-600">&gt;</span>
              <span className="text-white font-semibold">Writer Pitches</span>
            </nav>

            {/* Card 1 — Header Card */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-white tracking-tight">Writer Pitches</h1>
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                    {pitches.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Manage incoming freelance story proposals, investigations, and guide pitches from the Write For Us portal.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <Link
                  href="/write-for-us"
                  target="_blank"
                  className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition flex items-center gap-1.5"
                >
                  <span>View portal</span>
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </Link>

                <button
                  type="button"
                  onClick={loadPitches}
                  disabled={isLoadingPitches}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>{isLoadingPitches ? "Refreshing..." : "Refresh list"}</span>
                </button>
              </div>
            </div>

            {/* Card 2 — Status / Category Filter Strip */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[
                  { key: "all", label: "All", count: pitches.length },
                  { key: "pending", label: "Pending", count: pendingPitchesCount },
                  { key: "under_review", label: "Under Review", count: underReviewPitchesCount },
                  { key: "accepted", label: "Accepted", count: acceptedPitchesCount },
                  { key: "declined", label: "Declined", count: declinedPitchesCount },
                ].map((tab) => {
                  const isActiveTab = pitchFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setPitchFilter(tab.key);
                        setPitchPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                        isActiveTab
                          ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                          : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                          isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Card 3 — Search & Export Toolbar */}
            <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-xl">
                <select
                  value={pitchSearchColumn}
                  onChange={(e) => {
                    setPitchSearchColumn(e.target.value as "all" | "title" | "writer" | "category");
                    setPitchPage(1);
                  }}
                  aria-label="Select search column"
                  className="bg-[#111827] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#3b82f6] transition cursor-pointer"
                >
                  <option value="all">Select Search Column...</option>
                  <option value="title">Title</option>
                  <option value="writer">Writer / Email</option>
                  <option value="category">Category</option>
                </select>

                <div className="relative flex-1">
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
                    value={pitchSearchQuery}
                    onChange={(e) => {
                      setPitchSearchQuery(e.target.value);
                      setPitchPage(1);
                    }}
                    placeholder={
                      pitchSearchColumn === "all"
                        ? "Search pitches by title, writer, or category..."
                        : `Search by ${pitchSearchColumn}...`
                    }
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportPitchesCsv}
                className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </button>
            </div>

            {/* Card 4 — Data Table Card */}
            {isLoadingPitches ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                Loading pitch submissions...
              </div>
            ) : filteredPitches.length === 0 ? (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                <p className="text-sm text-slate-200 font-semibold">No pitch submissions found</p>
                <p className="text-xs text-slate-400 mt-1">
                  {pitchSearchQuery
                    ? `No pitch matches "${pitchSearchQuery}". Try another search term.`
                    : "No pitches in this filter status."}
                </p>
                {pitchSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPitchSearchQuery("")}
                    className="mt-4 px-3.5 py-1.5 rounded-lg bg-[#161e30] border border-[#253349] text-white text-xs hover:bg-[#253349] cursor-pointer"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                  <div className="col-span-5">Pitch</div>
                  <div className="col-span-2">Writer</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-1">Received</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="divide-y divide-[#1e293b]">
                  {paginatedPitches.map((item, pageIdx) => {
                    const isMenuOpen = openMenuKey === `pitch-${item.id}`;
                    const openUpward = paginatedPitches.length > 2 && pageIdx >= paginatedPitches.length - 2;
                    const statusBadgeClass =
                      item.status === "accepted"
                        ? "bg-[#161e30] text-white border-[#3b82f6]"
                        : item.status === "under_review"
                        ? "bg-[#253349] text-slate-100 border-[#3b82f6]"
                        : item.status === "declined"
                        ? "bg-[#0e131f] text-slate-500 border-[#1e293b]"
                        : "bg-[#111827] text-slate-400 border-[#253349]";
                    const statusLabel =
                      item.status === "under_review"
                        ? "Review"
                        : item.status === "accepted"
                        ? "Accepted"
                        : item.status === "declined"
                        ? "Declined"
                        : "Pending";

                    return (
                      <div
                        key={item.id}
                        className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors"
                      >
                        {/* Pitch Info */}
                        <div className="md:col-span-5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-slate-500">#{item.id}</span>
                            <h3
                              onClick={() => setSelectedPitch(item)}
                              className="text-sm font-bold text-slate-100 hover:text-white transition cursor-pointer truncate"
                              title={item.title}
                            >
                              {item.title}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5">{item.pitch}</p>
                        </div>

                        {/* Writer */}
                        <div className="md:col-span-2 min-w-0">
                          <div className="text-xs font-semibold text-slate-200 truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{item.email}</div>
                        </div>

                        {/* Category */}
                        <div className="md:col-span-2 flex items-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349] truncate">
                            {item.category}
                          </span>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-1 flex items-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeClass}`}>
                            {statusLabel}
                          </span>
                        </div>

                        {/* Received */}
                        <div className="md:col-span-1 text-xs text-slate-400 tabular-nums">
                          {new Date(item.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>

                        {/* Actions (3-dot icon menu) */}
                        <div className="md:col-span-1 flex items-center justify-end relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuKey(isMenuOpen ? null : `pitch-${item.id}`);
                            }}
                            aria-label="Pitch actions"
                            title="Actions"
                            className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <circle cx="12" cy="5" r="1.75" />
                              <circle cx="12" cy="12" r="1.75" />
                              <circle cx="12" cy="19" r="1.75" />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 ${
                                openUpward ? "bottom-10" : "top-10"
                              } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  setSelectedPitch(item);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                <span>View pitch</span>
                              </button>

                              <a
                                href={`mailto:${item.email}?subject=TheGamerX Pitch: ${encodeURIComponent(item.title)}`}
                                onClick={() => setOpenMenuKey(null)}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span>Email writer</span>
                              </a>

                              <div className="my-1 border-t border-[#1e293b]" />

                              {(
                                [
                                  { status: "pending", label: "Mark Pending" },
                                  { status: "under_review", label: "Mark Under Review" },
                                  { status: "accepted", label: "Accept pitch" },
                                  { status: "declined", label: "Decline pitch" },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.status}
                                  type="button"
                                  disabled={isSavingPitches || item.status === opt.status}
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    handleUpdatePitchStatus(item.id, opt.status);
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center justify-between transition cursor-pointer"
                                >
                                  <span>{opt.label}</span>
                                  {item.status === opt.status && (
                                    <span className="text-[10px] text-slate-400">Current</span>
                                  )}
                                </button>
                              ))}

                              <div className="my-1 border-t border-[#1e293b]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  handleDeletePitch(item.id);
                                }}
                                className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                              >
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>Delete pitch</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {renderTablePagination(safePitchPage, totalPitchPages, filteredPitches.length, pitchesPerPage, setPitchPage, "pitches")}
              </div>
            )}

            {/* Pitch Detail Modal */}
            {selectedPitch && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setSelectedPitch(null);
                }}
              >
                <div className="w-full max-w-2xl bg-[#0e131f] border border-[#1e293b] rounded-xl overflow-hidden shadow-2xl">
                  <div className="px-6 py-4 bg-[#111827] border-b border-[#1e293b] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">#{selectedPitch.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#161e30] text-slate-300 border border-[#253349]">
                        {selectedPitch.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPitch(null)}
                      className="w-7 h-7 rounded-lg bg-[#0e131f] text-slate-400 hover:text-white border border-[#1e293b] flex items-center justify-center cursor-pointer"
                    >
                      &times;
                    </button>
                  </div>

                  <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                    <div>
                      <h2 className="text-lg font-bold text-white">{selectedPitch.title}</h2>
                      <p className="text-xs text-slate-400 mt-1">
                        By <span className="text-slate-200 font-semibold">{selectedPitch.name}</span> ({selectedPitch.email})
                        {selectedPitch.estimatedWords ? ` · ${selectedPitch.estimatedWords}` : ""}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-[#080b11] border border-[#1e293b] text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {selectedPitch.pitch}
                    </div>

                    {selectedPitch.samples && (
                      <div className="text-xs text-slate-400">
                        <span className="font-semibold text-slate-200">Writing Samples:</span>{" "}
                        <span className="font-mono text-[11px] break-all">{selectedPitch.samples}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1e293b]">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Status:</span>
                        <select
                          value={selectedPitch.status}
                          disabled={isSavingPitches}
                          onChange={(e) => {
                            const nextStatus = e.target.value as PitchSubmission["status"];
                            handleUpdatePitchStatus(selectedPitch.id, nextStatus);
                            setSelectedPitch({ ...selectedPitch, status: nextStatus });
                          }}
                          className="bg-[#111827] border border-[#253349] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="under_review">Under Review</option>
                          <option value="accepted">Accepted</option>
                          <option value="declined">Declined</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedPitch.portfolioUrl && (
                          <a
                            href={selectedPitch.portfolioUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs border border-[#253349]"
                          >
                            Portfolio
                          </a>
                        )}
                        <a
                          href={`mailto:${selectedPitch.email}?subject=TheGamerX Pitch: ${encodeURIComponent(selectedPitch.title)}`}
                          className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold"
                        >
                          Reply via email
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* SECTION 6: IMAGEKIT.IO MEDIA LIBRARY */}
        {/* =================================================================== */}
        {activeSubView === "items" && activeSection === "media" && (() => {
          const filteredMedia = mediaFiles.filter((file) => {
            if (mediaFilter !== "all" && !file.filePath.includes(`/thegamerx/${mediaFilter}/`)) {
              return false;
            }
            if (mediaSearchQuery.trim()) {
              const q = mediaSearchQuery.toLowerCase();
              return (
                file.name.toLowerCase().includes(q) ||
                file.filePath.toLowerCase().includes(q) ||
                (file.tags || []).some((t) => t.toLowerCase().includes(q))
              );
            }
            return true;
          });

          const mediaPerPage = 10;
          const totalMediaPages = Math.max(1, Math.ceil(filteredMedia.length / mediaPerPage));
          const safeMediaPage = Math.min(mediaPage, totalMediaPages);
          const paginatedMedia = filteredMedia.slice(
            (safeMediaPage - 1) * mediaPerPage,
            safeMediaPage * mediaPerPage
          );

          return (
            <div className="space-y-5">
              {/* Top Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400">
                <Link href="/admin" className="hover:text-white transition flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <span>Admin</span>
                </Link>
                <span className="text-slate-600">&gt;</span>
                <span>Assets</span>
                <span className="text-slate-600">&gt;</span>
                <span className="text-white font-semibold">Media Library</span>
              </nav>

              {/* Card 1 — Header Card */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] shadow-xs p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-xl font-bold text-white tracking-tight">Media Library (ImageKit.io)</h1>
                    <span className="bg-blue-500/10 text-blue-300 border border-blue-500/25 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
                      {mediaFiles.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload, inspect, tag, copy CDN URLs, and manage all images stored on ImageKit.io.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={loadMedia}
                    disabled={isLoadingMedia}
                    className="px-4 py-2 rounded-lg bg-[#161e30] hover:bg-[#253349] text-white text-xs font-medium border border-[#253349] transition cursor-pointer disabled:opacity-40"
                  >
                    {isLoadingMedia ? "Refreshing..." : "Refresh"}
                  </button>

                  <input
                    ref={mediaUploadInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleMediaLibraryUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => mediaUploadInputRef.current?.click()}
                    disabled={isUploadingMedia}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/40 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>{isUploadingMedia ? "Uploading..." : "Upload image"}</span>
                  </button>
                </div>
              </div>

              {/* Card 2 — Folder Filter Strip */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {[
                    { key: "all", label: "All" },
                    { key: "stories", label: "Stories" },
                    { key: "games", label: "Games" },
                    { key: "industry", label: "Analysis" },
                    { key: "reviews", label: "Hardware" },
                    { key: "hero", label: "Hero" },
                    { key: "media", label: "Media" },
                    { key: "uploads", label: "Uploads" },
                  ].map((tab) => {
                    const isActiveTab = mediaFilter === tab.key;
                    const count =
                      tab.key === "all"
                        ? mediaFiles.length
                        : mediaFiles.filter((f) => f.filePath.includes(`/thegamerx/${tab.key}/`)).length;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setMediaFilter(tab.key);
                          setMediaPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                          isActiveTab
                            ? "bg-blue-600/15 text-blue-400 border border-blue-500/40 font-semibold"
                            : "bg-transparent text-slate-400 hover:bg-[#141b2b] border border-transparent"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                            isActiveTab ? "bg-[#253349] text-white" : "bg-[#111827] text-slate-400"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card 3 — Search & Export Toolbar */}
              <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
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
                    value={mediaSearchQuery}
                    onChange={(e) => {
                      setMediaSearchQuery(e.target.value);
                      setMediaPage(1);
                    }}
                    placeholder="Search ImageKit files by name, folder, or tag..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#3b82f6] transition"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      "imagekit-media-export.csv",
                      ["FileID", "Name", "Path", "URL", "Width", "Height", "Tags"],
                      filteredMedia.map((f) => [
                        f.fileId,
                        f.name,
                        f.filePath,
                        f.url,
                        String(f.width || ""),
                        String(f.height || ""),
                        (f.tags || []).join("; "),
                      ])
                    )
                  }
                  className="rounded-lg border border-[#253349] bg-[#161e30] text-white hover:bg-[#253349] px-3.5 py-2 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Card 4 — Media Table Card */}
              {isLoadingMedia ? (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] py-24 text-center text-xs text-slate-400">
                  Loading ImageKit media library...
                </div>
              ) : filteredMedia.length === 0 ? (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b] p-12 text-center">
                  <p className="text-sm text-slate-200 font-semibold">No media files found</p>
                  <p className="text-xs text-slate-400 mt-1">Upload an image to ImageKit.io to get started.</p>
                </div>
              ) : (
                <div className="bg-[#0e131f] rounded-xl border border-[#1e293b]">
                  <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-3 bg-[#111827] border-b border-[#1e293b] rounded-t-xl text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    <div className="col-span-5">Image</div>
                    <div className="col-span-2">Dimensions</div>
                    <div className="col-span-3">Tags</div>
                    <div className="col-span-1">Size</div>
                    <div className="col-span-1 text-right">Actions</div>
                  </div>

                  <div className="divide-y divide-[#1e293b]">
                    {paginatedMedia.map((file, pageIdx) => {
                      const isMenuOpen = openMenuKey === `media-${file.fileId}`;
                      const openUpward = paginatedMedia.length > 2 && pageIdx >= paginatedMedia.length - 2;

                      return (
                        <div
                          key={file.fileId}
                          className="px-5 py-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4 hover:bg-[#141b2b] transition-colors"
                        >
                          <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                            <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#111827] border border-[#1e293b] flex-shrink-0">
                              <Image
                                src={file.thumbnail || file.url}
                                alt={file.name}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold text-slate-100 truncate" title={file.name}>
                                {file.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 truncate" title={file.url}>
                                {file.filePath}
                              </div>
                            </div>
                          </div>

                          <div className="md:col-span-2 text-xs text-slate-300 font-mono tabular-nums">
                            {file.width && file.height ? `${file.width} × ${file.height}` : "—"}
                          </div>

                          <div className="md:col-span-3 flex flex-wrap items-center gap-1">
                            {(file.tags || []).length > 0 ? (
                              (file.tags || []).slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded-full text-[10px] bg-[#161e30] text-slate-300 border border-[#253349]"
                                >
                                  {tag}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                          </div>

                          <div className="md:col-span-1 text-xs text-slate-400 tabular-nums">
                            {file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : "—"}
                          </div>

                          <div className="md:col-span-1 flex items-center justify-end relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuKey(isMenuOpen ? null : `media-${file.fileId}`);
                              }}
                              aria-label="Media actions"
                              title="Actions"
                              className="w-8 h-8 rounded-lg bg-[#111827] text-slate-300 hover:bg-[#161e30] hover:text-white border border-[#1e293b] flex items-center justify-center transition cursor-pointer"
                            >
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <circle cx="12" cy="5" r="1.75" />
                                <circle cx="12" cy="12" r="1.75" />
                                <circle cx="12" cy="19" r="1.75" />
                              </svg>
                            </button>

                            {isMenuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute right-0 ${
                                  openUpward ? "bottom-10" : "top-10"
                                } z-40 w-48 rounded-xl bg-[#111827] border border-[#253349] py-1.5 shadow-xl`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    navigator.clipboard?.writeText(file.url);
                                    setSaveMessage({ type: "success", text: `Copied URL: ${file.url}` });
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                                >
                                  <span>Copy CDN URL</span>
                                </button>

                                <a
                                  href={file.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={() => setOpenMenuKey(null)}
                                  className="block w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white transition"
                                >
                                  Open in new tab
                                </a>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setEditingMediaFile(file);
                                    setEditingMediaTags((file.tags || []).join(", "));
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                                >
                                  <span>Edit tags</span>
                                </button>

                                <div className="my-1 border-t border-[#1e293b]" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    handleDeleteMediaFile(file);
                                  }}
                                  className="w-full px-3.5 py-2 text-left text-xs text-slate-300 hover:bg-[#161e30] hover:text-white flex items-center gap-2.5 transition cursor-pointer"
                                >
                                  <span>Delete from ImageKit</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {renderTablePagination(safeMediaPage, totalMediaPages, filteredMedia.length, mediaPerPage, setMediaPage, "images")}
                </div>
              )}

              {/* Edit Media Tags Modal */}
              {editingMediaFile && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setEditingMediaFile(null);
                  }}
                >
                  <form
                    onSubmit={handleSaveMediaTags}
                    className="w-full max-w-md bg-[#0e131f] border border-[#1e293b] rounded-xl overflow-hidden shadow-2xl"
                  >
                    <div className="px-6 py-4 bg-[#111827] border-b border-[#1e293b] flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">Edit Image Tags</h2>
                      <button
                        type="button"
                        onClick={() => setEditingMediaFile(null)}
                        className="w-7 h-7 rounded-lg bg-[#0e131f] text-slate-400 hover:text-white border border-[#1e293b] flex items-center justify-center cursor-pointer"
                      >
                        &times;
                      </button>
                    </div>
                    <div className="p-6 space-y-3">
                      <p className="text-xs text-slate-400 font-mono truncate">{editingMediaFile.name}</p>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Tags (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={editingMediaTags}
                          onChange={(e) => setEditingMediaTags(e.target.value)}
                          placeholder="thegamerx, hero, news"
                          className="w-full px-3.5 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-slate-100 text-xs focus:outline-none focus:border-[#3b82f6]"
                        />
                      </div>
                    </div>
                    <div className="px-6 py-3.5 bg-[#111827] border-t border-[#1e293b] flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMediaFile(null)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#161e30] text-white text-xs border border-[#253349] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-950/40 text-xs font-semibold cursor-pointer"
                      >
                        Save tags
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          );
        })()}

        {/* Reusable ImageKit Media Library Picker Modal */}
        {mediaPickerTarget && (() => {
          const q = mediaPickerSearch.trim().toLowerCase();
          const pickerFiles = q
            ? mediaFiles.filter(
                (f) =>
                  f.name.toLowerCase().includes(q) ||
                  (f.filePath || "").toLowerCase().includes(q) ||
                  (Array.isArray(f.tags) && f.tags.some((t) => t.toLowerCase().includes(q)))
              )
            : mediaFiles;

          return (
            <div
              className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget) setMediaPickerTarget(null);
              }}
            >
              <div className="w-full max-w-4xl max-h-[85vh] flex flex-col bg-[#0e131f] border border-blue-500/30 rounded-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 bg-[#111827] border-b border-[#1e293b] flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Select Image from ImageKit Media Library
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      For: <span className="text-blue-400 font-semibold">{mediaPickerTarget.label}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMediaPickerTarget(null)}
                      className="w-8 h-8 rounded-lg bg-[#0e131f] text-slate-400 hover:text-white border border-[#1e293b] flex items-center justify-center text-lg leading-none cursor-pointer"
                    >
                      &times;
                    </button>
                  </div>
                </div>

                <div className="px-6 py-3 bg-[#0a0e17] border-b border-[#1e293b] flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={mediaPickerSearch}
                    onChange={(e) => setMediaPickerSearch(e.target.value)}
                    placeholder="Search ImageKit files by name, folder, or tag..."
                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#111827] border border-[#1e293b] text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={loadMedia}
                    className="px-3 py-2 rounded-lg bg-[#161e30] hover:bg-[#1e293b] text-xs text-slate-200 border border-[#253349] cursor-pointer"
                  >
                    Refresh
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {isLoadingMedia ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                      Loading images from ImageKit.io...
                    </div>
                  ) : pickerFiles.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                      No images found. Upload images from the <span className="text-blue-400 font-semibold">Media Library</span> page first.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                      {pickerFiles.map((file) => (
                        <button
                          key={file.fileId}
                          type="button"
                          onClick={() => {
                            mediaPickerTarget.onSelect(file.url);
                            setMediaPickerTarget(null);
                          }}
                          className="group text-left rounded-xl bg-[#080b11] border border-[#1e293b] hover:border-blue-500 overflow-hidden transition cursor-pointer"
                        >
                          <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                            <Image
                              src={file.thumbnail || file.url}
                              alt={file.name}
                              fill
                              sizes="200px"
                              className="object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                          <div className="p-2.5">
                            <p className="text-[11px] font-semibold text-slate-200 truncate group-hover:text-blue-400">
                              {file.name}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                              {file.width && file.height ? `${file.width}×${file.height}` : file.filePath}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </main>
      </div>
    </div>
  );
}
