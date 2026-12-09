"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Trash2, LogIn } from "lucide-react";
import { formatTerminalDate } from "@/lib/utils";
import { CommentWithAuthor } from "@/types";

interface CommentSectionProps {
  postId: string;
  initialComments: CommentWithAuthor[];
}

export default function CommentSection({
  postId,
  initialComments,
}: CommentSectionProps) {
  const { data: session } = useSession();
  const [comments, setComments] = useState<CommentWithAuthor[]>(initialComments);
  const [newContent, setNewContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newContent.trim() }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error || "Failed to post comment");
        return;
      }

      setComments((prev) => [...prev, json.data]);
      setNewContent("");
    } catch {
      setError("Network error — please try again");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("Delete this comment?")) {
      return;
    }

    setDeletingId(commentId);
    try {
      const res = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        alert("Couldn't delete — you may not have permission");
        return;
      }

      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      alert("Network error — please try again");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="comments" className="mt-12 space-y-6">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <h2 className="text-base font-semibold text-[var(--text-main)]">
          Comments{" "}
          <span className="font-normal text-[var(--text-dim)]">({comments.length})</span>
        </h2>
      </div>

      {session?.user ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center justify-between text-sm text-[var(--text-dim)]">
            <span>
              Commenting as{" "}
              <span className="font-medium text-[var(--text-main)]">
                {session.user.name || session.user.email}
              </span>
            </span>
            <span className="text-xs">{newContent.length}/1500</span>
          </div>

          {error && (
            <div className="rounded-lg bg-[var(--color-danger)]/10 px-3 py-2 text-sm text-[var(--color-danger)]">
              {error}
            </div>
          )}

          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Add a note, a correction, or another source…"
            rows={3}
            maxLength={1500}
            required
            className="w-full resize-y rounded-xl border border-[var(--border-bright)] bg-transparent p-3 text-sm text-[var(--text-main)] outline-none transition-colors placeholder:text-[var(--text-dim)] focus:border-[var(--text-dim)]"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !newContent.trim()}
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting ? "Posting…" : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="py-4 text-center">
          <p className="mb-3 text-sm text-[var(--text-dim)]">
            Sign in to join the discussion.
          </p>
          <Link
            href={`/auth/signin?callbackUrl=/dispatch/${postId}`}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign in</span>
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-dim)]">
            No comments yet — be the first.
          </p>
        ) : (
          comments.map((comment) => {
            const authorName =
              comment.author?.name || comment.author?.email || "anonymous";
            const isCurrentUser = session?.user?.id === comment.authorId;
            const canDelete = isCurrentUser || session?.user?.isAdmin;

            return (
              <div key={comment.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/operator/${comment.author?.id || comment.authorId || "root"}`}
                      className="font-medium text-[var(--text-main)] hover:underline"
                      title={`More from @${authorName}`}
                    >
                      @{authorName}
                    </Link>
                    {comment.author?.isAdmin && (
                      <span className="rounded-full bg-[var(--accent-muted)] px-2 py-0.5 text-xs text-[var(--text-dim)]">
                        Editor
                      </span>
                    )}
                    <span className="text-xs text-[var(--text-dim)]">
                      {formatTerminalDate(comment.createdAt)}
                    </span>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      disabled={deletingId === comment.id}
                      className="p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--color-danger)]"
                      title="Delete comment"
                      aria-label="Delete comment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-sm leading-relaxed whitespace-pre-line text-[var(--text-main)]">
                  {comment.content}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
