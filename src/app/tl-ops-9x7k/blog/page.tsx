'use client';

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Link2,
  ImagePlus,
  Upload,
  Sparkles,
  Eye,
  EyeOff,
  Star,
  Trash2,
  Edit3,
  Plus,
  Loader2,
  ExternalLink,
  Hash,
  Tag,
  Search,
  FileText,
  Heading1,
  Heading2,
  Heading3,
} from "lucide-react";
import { toast } from "sonner";

interface BlogPostItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  hashtags: string[];
  seoKeywords: string[];
  authorName: string;
  readTimeMinutes: number;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
}

const CATEGORIES = [
  "Trading Psychology",
  "Risk Management",
  "Playbooks & Setups",
  "Market Analytics",
  "Platform Guides",
  "Others",
];

const TOPIC_ATTRIBUTE_OPTIONS = [
  "Discipline Score",
  "Trading Psychology",
  "Risk Management",
  "Position Sizing",
  "Execution Audit",
  "Revenge Trading",
  "Nifty F&O",
  "Options Trading",
  "Price Action",
  "Broker CSV Sync",
  "Forex",
  "Crypto",
];

function FieldNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
      <span className="font-semibold text-emerald-600 dark:text-emerald-400">Note:</span>{" "}
      {children}
    </p>
  );
}

export default function AdminBlogStudioPage() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [tagsInput, setTagsInput] = useState("");
  const [hashtagsInput, setHashtagsInput] = useState("");
  const [seoKeywordsInput, setSeoKeywordsInput] = useState("");
  const [authorName, setAuthorName] = useState("Vipul Pangeni");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const editorRef = useRef<HTMLDivElement>(null);
  const inlineImgInputRef = useRef<HTMLInputElement>(null);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blog", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load blog posts");
      setPosts(data.posts || []);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load blog posts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setCoverImage("");
    setCategory(CATEGORIES[0]);
    setTagsInput("");
    setHashtagsInput("");
    setSeoKeywordsInput("");
    setAuthorName("Vipul Pangeni");
    setIsFeatured(false);
    setIsPublished(true);
    if (editorRef.current) {
      editorRef.current.innerHTML = "<p><br></p>";
    }
  };

  const loadPostIntoEditor = (post: BlogPostItem) => {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt);
    setCoverImage(post.coverImage || "");
    setCategory(post.category || CATEGORIES[0]);
    setTagsInput(post.tags.join(", "));
    setHashtagsInput(post.hashtags.join(", "));
    setSeoKeywordsInput(post.seoKeywords.join(", "));
    setAuthorName(post.authorName || "Vipul Pangeni");
    setIsFeatured(post.isFeatured);
    setIsPublished(post.isPublished);
    if (editorRef.current) {
      editorRef.current.innerHTML = post.contentHtml || "<p><br></p>";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const execFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(command, false, value);
    } catch {}
  };

  const handleInsertLink = () => {
    const url = window.prompt("Enter destination URL (https://...):");
    if (url && url.trim()) {
      execFormat("createLink", url.trim());
    }
  };

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/collage/upload", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.url;
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadToCloudinary(file);
      setCoverImage(url);
      toast.success("Front card cover image uploaded!");
    } catch (err: any) {
      toast.error(err?.message || "Cover upload failed");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    try {
      const url = await uploadToCloudinary(file);
      editorRef.current?.focus();
      document.execCommand(
        "insertHTML",
        false,
        `<p><img src="${url}" alt="${file.name.replace(/"/g, "")}" style="max-width:100%; border-radius:12px; margin:16px 0;" /></p>`
      );
      toast.success("Image inserted into article!");
    } catch (err: any) {
      toast.error(err?.message || "Inline image upload failed");
    } finally {
      setUploadingInline(false);
      if (inlineImgInputRef.current) inlineImgInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const contentHtml = editorRef.current?.innerHTML?.trim() || "";
    const plainText = contentHtml.replace(/<[^>]*>/g, "").trim();

    if (!title.trim() || !plainText) {
      toast.error("Please enter both a blog title and article content.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: editingId,
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        contentHtml,
        coverImage: coverImage.trim() || null,
        category,
        tags: tagsInput,
        hashtags: hashtagsInput,
        seoKeywords: seoKeywordsInput,
        authorName: authorName.trim() || "Vipul Pangeni",
        isFeatured,
        isPublished,
      };

      const res = await fetch("/api/admin/blog", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save blog post");

      toast.success(editingId ? "Blog post updated!" : "Blog post published!");
      resetForm();
      fetchPosts();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save blog post");
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (post: BlogPostItem, field: "isPublished" | "isFeatured") => {
    try {
      const res = await fetch("/api/admin/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: post.id, [field]: !post[field] }),
      });
      if (!res.ok) throw new Error("Update failed");
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, [field]: !p[field] } : p))
      );
    } catch {
      toast.error("Failed to update post");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/blog?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) resetForm();
      toast.success("Blog post deleted");
    } catch {
      toast.error("Failed to delete blog post");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-500" />
            Blog Studio
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Write and publish editorial articles for{" "}
            <Link href="/blog" target="_blank" className="text-emerald-500 font-semibold hover:underline">
              tradinglekha.com/blog
            </Link>{" "}
            with rich formatting, cover cards, tags, hashtags, and SEO keywords.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary text-xs font-semibold hover:bg-secondary/80 cursor-pointer"
          >
            <Plus size={14} />
            New Post
          </button>
        )}
      </div>

      {/* Blog Composer Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Title, Slug, Excerpt, Rich Text Editor */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                1. Blog Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How to Eliminate Revenge Trading in Nifty Options"
                required
                className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-border bg-background text-sm font-semibold outline-none focus:border-emerald-500"
              />
              <FieldNote>
                Write a clear, high-interest headline addressing the exact trading problem or strategy readers search for.
              </FieldNote>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  2. URL Slug (Optional)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="mt-1.5 w-full h-10 px-3.5 rounded-xl border border-border bg-background text-xs font-mono outline-none focus:border-emerald-500"
                />
                <FieldNote>
                  Leave blank to auto-generate from the title, or enter short hyphenated keywords for the URL.
                </FieldNote>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  3. Category &amp; Author
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 px-2.5 rounded-xl border border-border bg-background text-xs font-semibold outline-none focus:border-emerald-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Author name"
                    className="h-10 px-2.5 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500"
                  />
                </div>
                <FieldNote>
                  Choose the primary topic pillar so readers can filter by category on the blog page.
                </FieldNote>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                4. Short Summary / Excerpt
              </label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={2}
                placeholder="1–2 crisp sentences summarizing the key takeaway for the front card and Google snippet..."
                className="mt-1.5 w-full p-3 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500 resize-y"
              />
              <FieldNote>
                Shown directly below the headline on blog cards and used as the meta description for search previews.
              </FieldNote>
            </div>

            {/* Notes-style Rich Text Editor */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                5. Article Content (Rich Text Editor) *
              </label>
              <div className="mt-1.5 rounded-xl border border-border bg-background overflow-hidden">
                <div className="flex flex-wrap items-center gap-1 p-2 border-b border-border bg-secondary/40">
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "<h1>")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Heading 1"
                  >
                    <Heading1 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "<h2>")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Heading 2"
                  >
                    <Heading2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "<h3>")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Heading 3"
                  >
                    <Heading3 size={14} />
                  </button>
                  <div className="w-px h-4 bg-border mx-1" />
                  <button
                    type="button"
                    onClick={() => execFormat("bold")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Bold"
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("italic")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Italic"
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("underline")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Underline"
                  >
                    <Underline size={14} />
                  </button>
                  <div className="w-px h-4 bg-border mx-1" />
                  <button
                    type="button"
                    onClick={() => execFormat("insertUnorderedList")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Bullet List"
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("insertOrderedList")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Numbered List"
                  >
                    <ListOrdered size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "<blockquote>")}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Quote"
                  >
                    <Quote size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={handleInsertLink}
                    className="p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                    title="Insert Link"
                  >
                    <Link2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => inlineImgInputRef.current?.click()}
                    disabled={uploadingInline}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-secondary text-xs font-semibold text-emerald-500 cursor-pointer disabled:opacity-50"
                    title="Upload and insert image inside article"
                  >
                    {uploadingInline ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
                    <span>Insert Image</span>
                  </button>
                  <input
                    ref={inlineImgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleInlineImageUpload}
                  />
                </div>

                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="min-h-[260px] max-h-[480px] overflow-y-auto p-4 text-sm leading-relaxed text-foreground outline-none prose prose-sm dark:prose-invert max-w-none"
                />
              </div>
              <FieldNote>
                Use headings, bullet lists, quotes, and inline chart/trade screenshots just like the Notes editor.
              </FieldNote>
            </div>
          </div>

          {/* Right 5 cols: Front Card Cover Image + Tags + Hashtags + SEO Keywords */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                6. Front Card Cover Image
              </label>
              <label className="mt-1.5 flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-border hover:border-emerald-500/60 bg-secondary/30 cursor-pointer transition-colors overflow-hidden relative">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : uploadingCover ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Uploading uncompressed cover...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-center px-4">
                    <Upload className="h-5 w-5 text-emerald-500" />
                    <span className="text-xs font-semibold text-foreground">
                      Click to upload Front Card Image
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      16:9 PNG, JPG, or WebP (stored uncompressed)
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                />
              </label>
              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Or paste cover image URL (https://...)"
                className="mt-2 w-full h-9 px-3 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500"
              />
              <FieldNote>
                Displayed as the hero thumbnail on the Blog card grid and as the OpenGraph social share image.
              </FieldNote>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Tag size={12} className="text-emerald-500" />
                7. Topics &amp; Attributes
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TOPIC_ATTRIBUTE_OPTIONS.map((topic) => {
                  const currentList = tagsInput
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const active = currentList.some(
                    (t) => t.toLowerCase() === topic.toLowerCase()
                  );
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        const next = active
                          ? currentList.filter((t) => t.toLowerCase() !== topic.toLowerCase())
                          : [...currentList, topic];
                        setTagsInput(next.join(", "));
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
                          : "bg-secondary/50 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Click topics above or type custom ones (comma-separated)"
                className="mt-2 w-full h-10 px-3 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500"
              />
              <FieldNote>
                Choose preset topics &amp; attributes above or enter custom comma-separated ones.
              </FieldNote>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Hash size={12} className="text-emerald-500" />
                8. Hashtags
              </label>
              <input
                type="text"
                value={hashtagsInput}
                onChange={(e) => setHashtagsInput(e.target.value)}
                placeholder="#TradingPsychology, #RiskManagement, #PriceAction, #Tradinglekha"
                className="mt-1.5 w-full h-10 px-3 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500"
              />
              <FieldNote>
                Add popular hashtags for the topic you are writing about (auto-prefixed with # if omitted).
              </FieldNote>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Search size={12} className="text-emerald-500" />
                9. Google SEO Keywords
              </label>
              <textarea
                value={seoKeywordsInput}
                onChange={(e) => setSeoKeywordsInput(e.target.value)}
                rows={2}
                placeholder="free trading journal, stop revenge trading, options trading psychology, F&O risk calculator"
                className="mt-1.5 w-full p-2.5 rounded-xl border border-border bg-background text-xs outline-none focus:border-emerald-500 resize-y"
              />
              <FieldNote>
                Write the exact high-volume search phrases traders type into Google so search crawlers index this article.
              </FieldNote>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1 border-t border-border/60">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-border accent-emerald-500"
                />
                <span>Featured on top</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-border accent-emerald-500"
                />
                <span>Publish immediately</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span>{editingId ? "Save Changes" : "Publish Blog Post"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Published & Draft Posts List */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">All Blog Posts ({posts.length})</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-muted-foreground">Loading blog posts...</div>
        ) : posts.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No blog posts created yet. Write your first article above.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {posts.map((post) => (
              <div
                key={post.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-secondary/20 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {post.coverImage ? (
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-16 h-11 rounded-lg object-cover border border-border shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-11 rounded-lg bg-secondary border border-border flex items-center justify-center shrink-0">
                      <FileText size={16} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground truncate">{post.title}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        {post.category}
                      </span>
                      {!post.isPublished && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          Draft
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                      /blog/{post.slug} • {post.readTimeMinutes} min read • {post.tags.slice(0, 3).join(", ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground"
                    title="View live post"
                  >
                    <ExternalLink size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFlag(post, "isFeatured")}
                    className={`p-2 rounded-lg border border-border hover:bg-secondary cursor-pointer ${
                      post.isFeatured ? "text-amber-500" : "text-muted-foreground"
                    }`}
                    title="Toggle Featured"
                  >
                    <Star size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlag(post, "isPublished")}
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                    title={post.isPublished ? "Unpublish" : "Publish"}
                  >
                    {post.isPublished ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadPostIntoEditor(post)}
                    className="p-2 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Edit Post"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(post.id)}
                    className="p-2 rounded-lg border border-border hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 cursor-pointer"
                    title="Delete Post"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
