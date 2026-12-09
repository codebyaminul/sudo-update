import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import { PostStatus } from "@prisma/client";
import { DEMO_POSTS } from "@/lib/mock-data";
import PostCard from "@/components/feed/PostCard";
import { formatTerminalDate } from "@/lib/utils";
import {
  Terminal,
  Shield,
  ArrowLeft,
  Radio,
  MessageSquare,
  Award,
  Zap,
  Calendar,
  KeyRound,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface OperatorPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: OperatorPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Operator Dossier // sudo update`,
    description: `Community intelligence operator cryptographic profile and transmission record.`,
  };
}

async function getOperatorDossier(id: string) {
  try {
    const operator = await prisma.user.findFirst({
      where: {
        OR: [{ id }, { email: id }, { name: id }],
      },
      include: {
        posts: {
          where: { status: PostStatus.APPROVED },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                isAdmin: true,
              },
            },
            _count: { select: { boosts: true, comments: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            comments: true,
            boosts: true,
          },
        },
      },
    });

    if (operator) {
      let totalBoosts = 0;
      for (const p of operator.posts) {
        totalBoosts += p._count?.boosts ?? 0;
      }

      return {
        operator: {
          ...operator,
          totalBoosts,
        },
        isDemo: false,
      };
    }
  } catch (err) {
    console.error("Error fetching operator dossier:", err);
  }

  const matchingDemoPosts = DEMO_POSTS.filter(
    (p) => p.authorId === id || p.author?.name === id || id === "root" || id === "operator"
  );

  return {
    operator: {
      id: id || "usr_root_admin_001",
      name: id === "operator" ? "chief_operator" : "root_operator",
      email: id === "operator" ? "operator@sudoupdate.dev" : "root@sudoupdate.dev",
      image: "https://avatars.githubusercontent.com/u/9919?s=200&v=4",
      isAdmin: id !== "operator",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14),
      updatedAt: new Date(),
      posts: matchingDemoPosts.length > 0 ? matchingDemoPosts : DEMO_POSTS.slice(0, 4),
      totalBoosts: 84,
      _count: {
        comments: 16,
        boosts: 32,
      },
    },
    isDemo: true,
  };
}

export default async function OperatorDossierPage({ params }: OperatorPageProps) {
  const { id } = await params;
  const { operator, isDemo } = await getOperatorDossier(id);

  if (!operator) {
    notFound();
  }

  const displayName = operator.name || operator.email?.split("@")[0] || "operator";
  const dispatchesCount = operator.posts.length;
  const totalBoosts = operator.totalBoosts;
  const commentsCount = operator._count.comments;
  const reputationScore = dispatchesCount * 10 + totalBoosts * 5 + commentsCount * 2;

  let clearanceTitle = "RECON_SCOUT (LVL 4)";
  let clearanceBadgeClass = "border-[var(--text-dim)] text-[var(--text-dim)] bg-[var(--bg-surface)]";

  if (operator.isAdmin) {
    clearanceTitle = "ROOT_DIRECTOR (LVL 0)";
    clearanceBadgeClass =
      "border-[var(--color-danger)] text-[var(--color-danger)] bg-[var(--color-danger)]/10 shadow-[0_0_12px_rgba(255,85,85,0.3)]";
  } else if (totalBoosts >= 50) {
    clearanceTitle = "CHIEF_INTEL_OFFICER (LVL 1)";
    clearanceBadgeClass =
      "border-[#00f0ff] text-[#00f0ff] bg-[#00f0ff]/10 shadow-[0_0_12px_rgba(0,240,255,0.3)]";
  } else if (totalBoosts >= 15) {
    clearanceTitle = "FIELD_OPERATOR (LVL 2)";
    clearanceBadgeClass =
      "border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-muted)] shadow-[0_0_12px_rgba(0,255,102,0.3)]";
  } else if (dispatchesCount >= 1) {
    clearanceTitle = "VERIFIED_AGENT (LVL 3)";
    clearanceBadgeClass = "border-[var(--status-developing)] text-[var(--status-developing)] bg-[var(--status-developing)]/10";
  }

  const fingerprint = `SHA256:${Buffer.from(operator.id + operator.email)
    .toString("hex")
    .slice(0, 24)
    .toUpperCase()}`;

  return (
    <div className="space-y-8 font-mono select-none">
      <div className="flex items-center justify-between text-xs text-[var(--text-dim)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 hover:text-[var(--accent)] transition-colors py-1 px-2 border border-transparent hover:border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>guest@sudoupdate:~$ cd .. // RETURN_TO_FEED</span>
        </Link>
        <span className="text-[11px] text-[var(--text-dim)] hidden sm:inline">
          DOSSIER_LOC: /operators/{operator.id}
        </span>
      </div>

      <div className="border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 hud-chamfer-top space-y-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 border-2 border-[var(--accent)] bg-[var(--bg-primary)] flex items-center justify-center hud-chamfer-top shrink-0 text-xl font-bold text-[var(--accent)] shadow-[0_0_15px_rgba(0,255,102,0.2)]">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h1 className="text-2xl font-bold text-[var(--text-main)] tracking-tight">
                  @{displayName}
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 border ${clearanceBadgeClass}`}
                >
                  {clearanceTitle}
                </span>
              </div>
              <div className="text-xs text-[var(--text-dim)] flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-[var(--accent)]" />
                  ID: #{operator.id.slice(-8)}
                </span>
                <span className="text-[var(--text-dim)]">|</span>
                <span className="flex items-center gap-1 text-[var(--text-dim)]">
                  <Calendar className="w-3 h-3" />
                  JOINED: {formatTerminalDate(operator.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end text-xs text-[var(--text-dim)] space-y-1 bg-[var(--bg-primary)] p-3 border border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <span className="text-[var(--accent)] font-bold">NODE_STATUS: ACTIVE</span>
            </div>
            <div className="text-[10px] text-[var(--text-dim)] break-all">
              {fingerprint}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] hud-chamfer">
            <div className="text-[10px] text-[var(--text-dim)] mb-1 flex items-center gap-1">
              <Radio className="w-3 h-3 text-[var(--accent)]" />
              DISPATCHES FILED
            </div>
            <div className="text-2xl font-extrabold text-[var(--text-main)]">
              {dispatchesCount}
            </div>
          </div>

          <div className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] hud-chamfer">
            <div className="text-[10px] text-[var(--text-dim)] mb-1 flex items-center gap-1">
              <Zap className="w-3 h-3 text-[var(--accent)]" />
              SIGNAL AMPLIFIED
            </div>
            <div className="text-2xl font-extrabold text-[var(--accent)] text-phosphor-glow">
              {totalBoosts}
            </div>
          </div>

          <div className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] hud-chamfer">
            <div className="text-[10px] text-[var(--text-dim)] mb-1 flex items-center gap-1">
              <MessageSquare className="w-3 h-3 text-[#00f0ff]" />
              FIELD NOTES
            </div>
            <div className="text-2xl font-extrabold text-[#00f0ff]">
              {commentsCount}
            </div>
          </div>

          <div className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] hud-chamfer">
            <div className="text-[10px] text-[var(--text-dim)] mb-1 flex items-center gap-1">
              <Award className="w-3 h-3 text-[var(--status-developing)]" />
              REPUTATION SCORE
            </div>
            <div className="text-2xl font-extrabold text-[var(--status-developing)]">
              {reputationScore} PTS
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-main)]">
            <Terminal className="w-4 h-4 text-[var(--accent)]" />
            <span>
              // TRANSMISSION_ARCHIVE [@{displayName} // {dispatchesCount} DISPATCHES]
            </span>
          </div>
          <span className="text-[10px] text-[var(--text-dim)]">
            CLEARANCE: VERIFIED_PUBLIC
          </span>
        </div>

        {dispatchesCount === 0 ? (
          <div className="p-12 border border-dashed border-[var(--border-subtle)] bg-[var(--bg-card)] text-center hud-chamfer">
            <p className="text-xs text-[var(--text-dim)]">
              // NO VERIFIED DISPATCHES FILED UNDER THIS OPERATOR DOSSIER.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {operator.posts.map((post) => (
              <PostCard key={post.id} post={post as any} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}