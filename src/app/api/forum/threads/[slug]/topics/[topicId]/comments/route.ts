import { NextRequest, NextResponse } from "next/server";
import { ensureForumThreadForSlug } from "@/lib/forum";
import { createDiscussionComment } from "@/lib/forumDiscussions";
import { getGamerFromRequest } from "@/lib/forumAuth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; topicId: string }> }
) {
  try {
    const { slug, topicId } = await params;
    const body = await req.json();
    const { content, authorName, userId } = body;

    if (!content?.trim()) {
      return NextResponse.json(
        { success: false, message: "Comment cannot be empty." },
        { status: 400 }
      );
    }

    const { thread: ensured } = await ensureForumThreadForSlug(slug);
    const currentGamer = getGamerFromRequest(req);
    const displayName = currentGamer
      ? currentGamer.displayName || currentGamer.username
      : authorName?.trim() || "GamerPlayer";

    const comment = await createDiscussionComment({
      gameId: ensured?.id || slug,
      gameSlug: slug,
      topicId,
      parentId: topicId,
      userId: currentGamer?.id || (typeof userId === "string" ? userId : null),
      authorName: displayName,
      content: content.trim(),
    });

    return NextResponse.json({ success: true, comment });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to post comment";
    const status = message.startsWith("Topic not found") ? 404 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}
