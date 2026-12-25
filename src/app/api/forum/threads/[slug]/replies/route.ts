import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/betterAuth";
import { addReplyToThread, ensureForumThreadForSlug } from "@/lib/forum";
import { ForumReply } from "@/types";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Please sign in to post a comment." },
        { status: 401 }
      );
    }

    const { slug } = await params;
    const body = await req.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { success: false, message: "Reply content cannot be empty" },
        { status: 400 }
      );
    }

    const authorName =
      session.user.name?.trim() ||
      session.user.email?.split("@")[0] ||
      "Member";

    const newReply: ForumReply = {
      id: `rep-${Date.now()}`,
      author: {
        name: authorName,
        badge: "Member",
        badgeColor: "#2563eb",
        postCount: 1,
      },
      createdAt: "Just now",
      content: content.trim(),
      upvotes: 1,
    };

    const { thread: ensured } = await ensureForumThreadForSlug(slug);
    if (!ensured) {
      return NextResponse.json(
        { success: false, message: "Discussion thread not found" },
        { status: 404 }
      );
    }

    const result = await addReplyToThread(slug, newReply);

    return NextResponse.json({
      success: true,
      message: "Reply posted successfully",
      reply: result.reply,
      thread: result.thread,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to post reply";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

