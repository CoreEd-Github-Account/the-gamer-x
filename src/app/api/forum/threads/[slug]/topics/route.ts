import { NextRequest, NextResponse } from "next/server";
import { ensureForumThreadForSlug } from "@/lib/forum";
import {
  createDiscussionTopic,
  getTopicsForGame,
} from "@/lib/forumDiscussions";
import { getGamerFromRequest } from "@/lib/forumAuth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const topics = await getTopicsForGame(slug);
    return NextResponse.json({ success: true, topics });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load topics";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json();
    const { title, content, tag, authorName, userId } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json(
        { success: false, message: "Topic title and content are required." },
        { status: 400 }
      );
    }

    const { thread: ensured } = await ensureForumThreadForSlug(slug);
    const currentGamer = getGamerFromRequest(req);
    const displayName = currentGamer
      ? currentGamer.displayName || currentGamer.username
      : authorName?.trim() || "GamerPlayer";

    const topic = await createDiscussionTopic({
      gameId: ensured?.id || slug,
      gameSlug: slug,
      userId: currentGamer?.id || (typeof userId === "string" ? userId : null),
      authorName: displayName,
      title: title.trim(),
      tag: tag?.trim() || "Discussion",
      content: content.trim(),
    });

    return NextResponse.json({ success: true, topic });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create topic";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
