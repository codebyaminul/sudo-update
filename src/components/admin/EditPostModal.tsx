"use client";

import React, { useState } from "react";
import { PostWithAuthor, CATEGORY_LABELS } from "@/types";
import { PostCategory } from "@prisma/client";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { X } from "lucide-react";

interface EditPostModalProps {
  post: PostWithAuthor;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedData: {
    title: string;
    content: string;
    category: PostCategory;
  }) => Promise<void>;
}

export default function EditPostModal({
  post,
  isOpen,
  onClose,
  onSave,
}: EditPostModalProps) {
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [category, setCategory] = useState<PostCategory>(post.category);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const categoryOptions = (Object.keys(CATEGORY_LABELS) as PostCategory[]).map(
    (cat) => ({
      value: cat,
      label: CATEGORY_LABELS[cat],
    })
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({ title, content, category });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <span className="text-sm font-medium text-[var(--text-main)]">Edit story</span>
          <button
            onClick={onClose}
            className="p-1 text-[var(--text-dim)] transition-colors hover:text-[var(--text-main)]"
            aria-label="Close editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-6">
          <div className="space-y-1">
            <label className="block text-sm text-[var(--text-dim)]">Headline</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block text-sm text-[var(--text-dim)]">Category</label>
            <Select
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-sm text-[var(--text-dim)]">Content</label>
            <Textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
            <Button variant="ghost" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSaving}>
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
