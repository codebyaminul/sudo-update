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
import { CATEGORY_LABELS, PostWithAuthor } from "@/types";
import { Send, CheckCircle2, AlertTriangle, Sparkles, Terminal, Clock, User, ArrowRight } from "lucide-react";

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
  const [successPayload, setSuccessPayload] = useState<any | null>(null);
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
        setServerError(data.error || "Failed to submit intelligence dispatch");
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
      setServerError("Network failure during packet transmission");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successPayload) {
    return (
      <div className="border border-[var(--accent)] bg-[var(--bg-card)] p-6 sm:p-8 space-y-4 font-mono hud-chamfer">
        <div className="flex items-center gap-3 text-[var(--accent)]">
          <CheckCircle2 className="w-8 h-8" />
          <div>
            <h2 className="text-lg font-bold">[ TRANSMISSION_ACK: 201_CREATED ]</h2>
            <p className="text-xs text-[var(--text-dim)]">PACKET ID: {successPayload.id}</p>
          </div>
        </div>

        <div className="p-4 bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-dim)] space-y-1">
          <div>&gt; STATUS: [PENDING_ROOT_VERIFICATION]</div>
          <div>&gt; HEADLINE: {successPayload.title}</div>
          <div>&gt; CATEGORY: {successPayload.category}</div>
          <div>&gt; QUEUE: Moderation Buffer</div>
        </div>

        <p className="text-xs text-[var(--text-dim)]">
          Your dispatch has entered the root moderation buffer. Once inspected and authorized by root, it will be mirrored to the live public dispatches feed.
        </p>

        <div className="flex items-center gap-3 pt-3">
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
            TRANSMIT ANOTHER PACKET
          </Button>
          <Button variant="secondary" onClick={() => router.push("/")}>
            RETURN TO FEED
          </Button>
        </div>
      </div>
    );
  }

  const previewAuthor = session?.user?.name || session?.user?.email || "current_operator";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-mono items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
        {serverError && (
          <div className="p-3 bg-[var(--color-danger)]/10 border border-[var(--color-danger)] text-[var(--color-danger)] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-dim)] uppercase tracking-wider block">
            Dispatch Headline <span className="text-[var(--accent)]">*</span>
          </label>
          <Input
            promptPrefix="headline:~$ "
            placeholder="e.g. Next.js 16 Drops Turbopack Build Times by 40%"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            maxLength={160}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-dim)] uppercase tracking-wider block">
              Intelligence Category <span className="text-[var(--accent)]">*</span>
            </label>
            <Select
              promptPrefix="tag:~$ "
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
              error={errors.category}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-dim)] uppercase tracking-wider block">
              Source Reference Link <span className="text-[var(--accent)]">*</span>
            </label>
            <Input
              promptPrefix="src:~$ "
              type="url"
              placeholder="https://example.com/press-release"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              error={errors.sourceUrl}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-dim)] uppercase tracking-wider block">
            Thumbnail Graphic URL (Optional)
          </label>
          <Input
            promptPrefix="media:~$ "
            type="url"
            placeholder="https://images.unsplash.com/photo-..."
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            error={errors.imageUrl}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-dim)] uppercase tracking-wider block">
            Intelligence Briefing / Body <span className="text-[var(--accent)]">*</span>
          </label>
          <Textarea
            promptPrefix="cat << INTEL_PAYLOAD"
            placeholder="Detailed briefing, key takeaways, and breakdown of the dispatch..."
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            error={errors.content}
            required
          />
        </div>

        <div className="pt-2 flex items-center justify-between">
          <span className="text-[11px] text-[var(--text-dim)]">
            &gt; Transmits to root buffer
          </span>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
          >
            <Send className="w-4 h-4" />
            DISPATCH PACKET
          </Button>
        </div>
      </form>

      <div className="lg:col-span-5 space-y-3 sticky top-24">
        <div className="flex items-center justify-between text-xs text-[var(--text-dim)] px-1">
          <span className="flex items-center gap-1.5 text-[var(--accent)] font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            LIVE_HUD_SIMULATION
          </span>
          <span className="text-[10px] text-[var(--text-dim)]">[REAL-TIME PREVIEW]</span>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--accent)]/60 shadow-[0_0_20px_rgba(0,255,102,0.1)] hud-chamfer overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[11px] text-[var(--text-dim)]">
            <div className="flex items-center gap-2">
              <CategoryBadge category={category} />
              <span className="text-[var(--text-dim)]">|</span>
              <span className="flex items-center gap-1 text-[var(--text-dim)]">
                <Clock className="w-3 h-3 text-[var(--text-dim)]" />
                JUST NOW
              </span>
            </div>
            <div className="flex items-center gap-1 text-[var(--text-dim)]">
              <User className="w-3 h-3 text-[var(--accent)]" />
              <span className="truncate max-w-[100px]">@{previewAuthor}</span>
            </div>
          </div>

          <TerminalImage
            src={imageUrl || null}
            alt={title || "Preview image"}
            aspectRatio="video"
          />

          <div className="p-4 space-y-3">
            <h3 className="text-base font-bold text-[var(--text-main)] line-clamp-2 leading-snug">
              {title || "[DISPATCH_HEADLINE_PLACEHOLDER]"}
            </h3>

            <p className="text-xs text-[var(--text-dim)] line-clamp-3 leading-relaxed whitespace-pre-line">
              {content || "Detailed intelligence body and findings will render here in real-time as you compose your payload..."}
            </p>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs border border-[var(--border-bright)] px-2 py-0.5 text-[var(--text-dim)]">
                [ ▲ 0 SIGNAL ]
              </span>
              <SourceBadge url={sourceUrl || "https://example.com"} />
            </div>
          </div>
        </div>

        <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-dim)] space-y-1">
          <div>&gt; VERIFICATION: Strict URL protocol validation</div>
          <div>&gt; CACHE_TAG: Tagged 'posts' upon root approval</div>
        </div>
      </div>
    </div>
  );
}