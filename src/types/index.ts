import { Post as PrismaPost, PostCategory, PostStatus, User as PrismaUser, Comment as PrismaComment } from "@prisma/client";

export { PostCategory, PostStatus };

export type CommentWithAuthor = PrismaComment & {
  author: Pick<PrismaUser, "id" | "name" | "image"> & {
    /** Only loaded for admin views; never sent to public pages. */
    email?: string | null;
    isAdmin?: boolean;
  };
};

export type PostWithAuthor = PrismaPost & {
  author: Pick<PrismaUser, "id" | "name" | "image"> & {
    /** Only loaded for admin views; never sent to public pages. */
    email?: string | null;
    isAdmin?: boolean;
  };
  _count?: {
    boosts: number;
    comments?: number;
  };
  hasBoosted?: boolean;
  comments?: CommentWithAuthor[];
};

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  TECH: "TECH",
  AI: "AI",
  ESPORTS: "ESPORTS",
  CINEMA: "CINEMA",
  SPORTS: "SPORTS",
  GLOBAL_NEWS: "WORLD",
  SCIENCE: "SCIENCE",
  BUSINESS: "BUSINESS",
  CLIMATE: "CLIMATE",
  HEALTH: "HEALTH",
  CYBERSECURITY: "CYBERSECURITY",
  MARKETS: "MARKETS",
};
