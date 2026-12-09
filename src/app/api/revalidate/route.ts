import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

// Called by the news pipeline after it publishes, so readers see new stories
// immediately instead of waiting for the 60-second cache to expire.
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let postIds: string[] = [];
  try {
    const body = (await request.json()) as { postIds?: unknown };
    if (Array.isArray(body.postIds)) postIds = body.postIds.filter((x): x is string => typeof x === "string").slice(0, 200);
  } catch {
    // empty body is fine
  }

  revalidatePath("/");
  revalidatePath("/status");
  revalidatePath("/today");
  revalidatePath("/section/[slug]", "page");
  revalidatePath("/rss.xml");
  revalidatePath("/feed.xml");
  for (const id of postIds) revalidatePath(`/dispatch/${id}`);

  return NextResponse.json({ ok: true, revalidated: postIds.length });
}
