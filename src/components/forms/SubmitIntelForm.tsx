"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { PostCategory } from "@prisma/client";
import { createPostSchema } from "@/lib/validations";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import TerminalImage from "@/components/ui/TerminalImage";
import CategoryBadge from "@/components/ui/CategoryBadge";
import SourceBadge from "@/components/feed/SourceBadge";
import { CATEGORY_LABELS } from "@/types";
import { Send, CheckCircle2, AlertTriangle } from "lucide-react";

export default function SubmitIntelForm() {
  const router = useRouter();
  const { data: session } = useSession();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<PostCategory>(PostCategory.TECH);
  const [imageUrl, setImageUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successPayload, setSuccessPayload] = useState<{ id: string; title: string; category: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const categoryOptions = (Object.keys(CATEGORY_LABELS) as PostCategory[]).map(
    (cat) => ({
      value: cat,
      label: CATEGORY_LABELS[cat],
    })
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const payload = {
      title,
      content,
      category,
      imageUrl: imageUrl.trim() || undefined,
      sourceUrl,
    };

    const result = createPostSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          fieldErrors[issue.path[0].toString()] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setServerError(data.error || "Failed to submit your story");
        if (data.details) {
          const detailErrors: Record<string, string> = {};
          Object.keys(data.details).forEach((k) => {
            detailErrors[k] = data.details[k][0];
          });
          setErrors(detailErrors);
        }
        return;
      }

      setSuccessPayload(data.data);
    } catch {
      setServerError("Network error — please try again");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successPayload) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-[var(--status-verified)]" />
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-main)]">Submitted for review</h2>
            <p className="text-sm text-[var(--text-dim)]">Story ID: {successPayload.id}</p>
          </div>
        </div>

        <div className="space-y-1 rounded-xl bg-[var(--accent-muted)] p-4 text-sm text-[var(--text-dim)]">
          <div>Status: Pending review</div>
          <div>Headline: {successPayload.title}</div>
          <div>Category: {successPayload.category}</div>
        </div>

        <p className="text-sm text-[var(--text-dim)]">
          Your story is in the moderation queue. Once an editor approves it, it will appear in
          the feed.
        </p>

        <div className="flex items-center gap-3 pt-2">
          <Button
            variant="primary"
            onClick={() => {
              setTitle("");
              setContent("");
              setImageUrl("");
              setSourceUrl("");
              setSuccessPayload(null);
            }}
          >
            Submit another
          </Button>
          <Button variant="secondary" onClick={() => router.push("/")}>
            Back to stories
          </Button>
        </div>
      </div>
    );
  }

  const previewAuthor = session?.user?.name || session?.user?.email || "you";

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
        {serverError && (
          <div className="flex items-center gap-2 rounded-xl bg-[var(--color-danger)]/10 px-4 py-3 text-sm text-[var(--color-danger)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm text-[var(--text-dim)]">
            Headline <span className="text-[var(--color-danger)]">*</span>
          </label>
          <Input
            placeholder="e.g. Next.js 16 cuts build times by 40%"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            maxLength={160}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm text-[var(--text-dim)]">
              Category <span className="text-[var(--color-danger)]">*</span>
            </label>
            <Select
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
              error={errors.category}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm text-[var(--text-dim)]">
              Source link <span className="text-[var(--color-danger)]">*</span>
            </label>
            <Input
              type="url"
              placeholder="https://example.com/article"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              error={errors.sourceUrl}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm text-[var(--text-dim)]">
            Image URL <span className="text-[var(--text-dim)]">(optional)</span>
          </label>
          <Input
            type="url"
            placeholder="https://images.unsplash.com/photo-…"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            error={errors.imageUrl}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm text-[var(--text-dim)]">
            Story <span className="text-[var(--color-danger)]">*</span>
          </label>
          <Textarea
            placeholder="Write your story — what happened, why it matters, and what your source says…"
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            error={errors.content}
            required
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-sm text-[var(--text-dim)]">Sent to the moderation queue</span>
          <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
            <Send className="h-4 w-4" />
            Submit story
          </Button>
        </div>
      </form>

      <div className="sticky top-24 space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between px-1 text-sm text-[var(--text-dim)]">
          <span className="font-medium text-[var(--text-main)]">Preview</span>
          <span className="text-xs">Updates as you type</span>
        </div>

        <div>
          <div className="overflow-hidden rounded-xl">
            <TerminalImage
              src={imageUrl || null}
              alt={title || "Preview image"}
              aspectRatio="video"
            />
          </div>

          <div className="pt-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs text-[var(--text-dim)]">
              <CategoryBadge category={category} />
              <span aria-hidden>·</span>
              <span>Just now</span>
              <span aria-hidden>·</span>
              <span>@{previewAuthor}</span>
            </div>

            <h3 className="text-base leading-snug font-semibold text-[var(--text-main)] line-clamp-2">
              {title || "Your headline will appear here"}
            </h3>

            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-[var(--text-dim)] line-clamp-3">
              {content || "Your story text will appear here as you write…"}
            </p>

            <div className="flex items-center justify-between pt-3 text-xs text-[var(--text-dim)]">
              <span>0 boosts</span>
              <SourceBadge url={sourceUrl || "https://example.com"} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
