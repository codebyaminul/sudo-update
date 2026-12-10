"use client";

import React, { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import { Shield, User, ArrowRight, GitBranch } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

// Quick logins only work in local development (see DEV_LOGIN_ENABLED in src/lib/auth.ts).
const DEV_LOGIN = process.env.NODE_ENV !== "production";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [customEmail, setCustomEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeRole, setActiveRole] = useState<string | null>(null);

  const handleDevSignIn = async (email: string, role: "root" | "operator") => {
    setIsLoading(true);
    setActiveRole(role);
    try {
      const result = await signIn("terminal-credentials", {
        email,
        role,
        callbackUrl,
        redirect: false,
      });

      if (result?.ok) {
        if (role === "root") {
          router.push(callbackUrl === "/" ? "/admin" : callbackUrl);
        } else {
          router.push(callbackUrl === "/" ? "/submit" : callbackUrl);
        }
        router.refresh();
      }
    } finally {
      setIsLoading(false);
      setActiveRole(null);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail) return;
    setIsLoading(true);
    try {
      const result = await signIn("terminal-credentials", {
        email: customEmail,
        role: "operator",
        callbackUrl,
        redirect: false,
      });
      if (result?.ok) {
        router.push(callbackUrl);
        router.refresh();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto my-8 max-w-xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-main)]">Sign in</h1>
        <p className="text-sm text-[var(--text-dim)]">
          {DEV_LOGIN
            ? "Choose how to sign in. The quick options are for local testing."
            : "Sign in with GitHub or Google to submit stories and comment."}
        </p>
      </div>

      <div className="space-y-3">
        {DEV_LOGIN && (
          <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            onClick={() => handleDevSignIn("root@sudoupdate.dev", "root")}
            disabled={isLoading}
            className="rounded-xl border border-[var(--border-bright)] p-4 text-left transition-colors hover:border-[var(--text-dim)] disabled:opacity-50"
          >
            <div className="mb-1 flex items-center gap-1.5 text-sm font-medium text-[var(--text-main)]">
              <Shield className="h-4 w-4 text-[var(--text-dim)]" />
              <span>Admin</span>
            </div>
            <div className="truncate text-sm text-[var(--text-dim)]">root@sudoupdate.dev</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-[var(--text-dim)]">
              <span>{activeRole === "root" ? "Signing in…" : "Go to moderation"}</span>
              <ArrowRight className="h-3 w-3" />
            </div>
          </button>

          <button
            onClick={() => handleDevSignIn("operator@sudoupdate.dev", "operator")}
            disabled={isLoading}
            className="rounded-xl border border-[var(--border-bright)] p-4 text-left transition-colors hover:border-[var(--text-dim)] disabled:opacity-50"
          >
            <div className="mb-1 flex items-center gap-1.5 text-sm font-medium text-[var(--text-main)]">
              <User className="h-4 w-4 text-[var(--text-dim)]" />
              <span>Contributor</span>
            </div>
            <div className="truncate text-sm text-[var(--text-dim)]">operator@sudoupdate.dev</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-[var(--text-dim)]">
              <span>{activeRole === "operator" ? "Signing in…" : "Go to submit"}</span>
              <ArrowRight className="h-3 w-3" />
            </div>
          </button>
        </div>

        <form onSubmit={handleCustomSubmit} className="space-y-2 pt-2">
          <label className="block text-sm text-[var(--text-dim)]" htmlFor="custom-email">
            Or sign in with an email:
          </label>
          <div className="flex gap-2">
            <Input
              id="custom-email"
              type="email"
              placeholder="you@example.com"
              value={customEmail}
              onChange={(e) => setCustomEmail(e.target.value)}
            />
            <Button type="submit" variant="secondary" size="md" isLoading={isLoading}>
              Sign in
            </Button>
          </div>
        </form>

          </>
        )}

        <div className={DEV_LOGIN ? "space-y-3 border-t border-[var(--border-subtle)] pt-4" : "space-y-3"}>
          {DEV_LOGIN && <span className="block text-sm text-[var(--text-dim)]">Or continue with:</span>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => signIn("github", { callbackUrl })}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-bright)] px-4 py-2.5 text-sm text-[var(--text-main)] transition-colors hover:border-[var(--text-dim)]"
            >
              <GitBranch className="h-4 w-4 text-[var(--text-dim)]" />
              <span>GitHub</span>
            </button>

            <button
              onClick={() => signIn("google", { callbackUrl })}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-bright)] px-4 py-2.5 text-sm text-[var(--text-main)] transition-colors hover:border-[var(--text-dim)]"
            >
              <span className="font-semibold">G</span>
              <span>Google</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto my-12 max-w-xl p-8 text-center text-sm text-[var(--text-dim)]">
          Loading…
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
