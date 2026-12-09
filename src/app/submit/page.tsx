import React from "react";
import { getCurrentUser } from "@/lib/auth-utils";
import SubmitIntelForm from "@/components/forms/SubmitIntelForm";
import Link from "next/link";

export default async function SubmitPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto my-12 max-w-xl space-y-4 text-center">
        <h1 className="text-xl font-semibold text-[var(--text-main)]">Sign in to submit</h1>

        <p className="text-sm leading-relaxed text-[var(--text-dim)]">
          You need an account to submit a story. Submissions are reviewed by an editor before
          they appear on the site.
        </p>

        <div className="pt-2">
          <Link
            href="/auth/signin"
            className="inline-flex rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--bg-primary)] transition-opacity hover:opacity-80"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-main)]">
          Submit a story
        </h1>
        <p className="mt-1 text-sm text-[var(--text-dim)]">
          Write your story and link the source. An editor reviews every submission before it
          goes live — the preview updates as you type.
        </p>
      </div>

      <SubmitIntelForm />
    </div>
  );
}
