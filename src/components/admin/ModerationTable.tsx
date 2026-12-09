"use client";

import React, { useState } from "react";
import { PostWithAuthor } from "@/types";
import { PostStatus, PostCategory } from "@prisma/client";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import CategoryBadge from "@/components/ui/CategoryBadge";
import TerminalImage from "@/components/ui/TerminalImage";
import SourceBadge from "@/components/feed/SourceBadge";
import EditPostModal from "@/components/admin/EditPostModal";
import { formatTerminalDate } from "@/lib/utils";
import { Check, X, Edit3, CheckCircle } from "lucide-react";

interface ModerationTableProps {
  initialPosts: PostWithAuthor[];
}

export default function ModerationTable({
  initialPosts,
}: ModerationTableProps) {
  const [posts, setPosts] = useState<PostWithAuthor[]>(initialPosts);
  const [activeEditingPost, setActiveEditingPost] = useState<PostWithAuthor | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleAction = async (id: string, status: PostStatus) => {
    setLoadingId(id);
    setNotification(null);

    try {
      const res = await fetch(`/api/admin/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotification({
          type: "error",
          message: data.error || `Failed to set post status to ${status}`,
        });
        return;
      }

      setPosts((prev) => prev.filter((p) => p.id !== id));
      setNotification({
        type: "success",
        message: `Story marked as ${status.toLowerCase()}.`,
      });
    } catch {
      setNotification({
        type: "error",
        message: "Network error — please try again.",
      });
    } finally {
      setLoadingId(null);
    }
  };

  const handleSaveEdit = async (updatedData: {
    title: string;
    content: string;
    category: PostCategory;
  }) => {
    if (!activeEditingPost) return;
    const id = activeEditingPost.id;
    setLoadingId(id);

    try {
      const res = await fetch(`/api/admin/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: PostStatus.PENDING,
          ...updatedData,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setNotification({
          type: "error",
          message: data.error || "Failed to update post content",
        });
        return;
      }

      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updatedData } : p))
      );
      setNotification({
        type: "success",
        message: "Story updated.",
      });
    } catch {
      setNotification({
        type: "error",
        message: "Network error — please try again.",
      });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {notification && (
        <div
          className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm ${
            notification.type === "success"
              ? "bg-[var(--accent-muted)] text-[var(--text-main)]"
              : "bg-[var(--color-danger)]/10 text-[var(--color-danger)]"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" && <CheckCircle className="h-4 w-4 shrink-0" />}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs transition-opacity hover:opacity-70"
          >
            Dismiss
          </button>
        </div>
      )}

      {posts.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-base font-medium text-[var(--text-main)]">Queue clear</p>
          <p className="mt-1 text-sm text-[var(--text-dim)]">
            No submissions waiting for review. New ones will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-dim)]">
                <th className="w-16 p-3 font-medium">Preview</th>
                <th className="p-3 font-medium">Headline &amp; source</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Submitter</th>
                <th className="p-3 font-medium">Submitted</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {posts.map((post) => {
                const isItemLoading = loadingId === post.id;
                const authorDisplay =
                  post.author?.name || post.author?.email || "anonymous";

                return (
                  <tr key={post.id} className="transition-colors hover:bg-[var(--bg-surface)]">
                    <td className="p-3 align-top">
                      <div className="h-12 w-16 overflow-hidden rounded-lg">
                        <TerminalImage
                          src={post.imageUrl}
                          alt="thumbnail"
                          aspectRatio="video"
                        />
                      </div>
                    </td>

                    <td className="max-w-md p-3 align-top">
                      <div className="mb-1 font-medium text-[var(--text-main)]">
                        {post.title}
                      </div>
                      <p className="mb-2 line-clamp-2 text-xs text-[var(--text-dim)]">
                        {post.content}
                      </p>
                      <SourceBadge url={post.sourceUrl} />
                    </td>

                    <td className="p-3 align-top whitespace-nowrap">
                      <CategoryBadge category={post.category} />
                    </td>

                    <td className="p-3 align-top whitespace-nowrap text-[var(--text-dim)]">
                      @{authorDisplay}
                    </td>

                    <td className="p-3 align-top whitespace-nowrap text-[var(--text-dim)]">
                      {formatTerminalDate(post.createdAt)}
                    </td>

                    <td className="p-3 align-top whitespace-nowrap">
                      <StatusBadge status={post.status} />
                    </td>

                    <td className="p-3 align-top text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleAction(post.id, PostStatus.APPROVED)}
                          disabled={isItemLoading}
                          title="Approve and publish"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setActiveEditingPost(post)}
                          disabled={isItemLoading}
                          title="Edit headline or content"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>

                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleAction(post.id, PostStatus.REJECTED)}
                          disabled={isItemLoading}
                          title="Reject this submission"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeEditingPost && (
        <EditPostModal
          post={activeEditingPost}
          isOpen={Boolean(activeEditingPost)}
          onClose={() => setActiveEditingPost(null)}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  );
}
