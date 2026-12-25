import { NextRequest, NextResponse } from "next/server";
import { applyForumVote, ensureForumThreadForSlug } from "@/lib/forum";
import { voteDiscussion } from "@/lib/forumDiscussions";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json();
    const {
      targetType,
      topicId,
      commentId,
      deltaLikes = 0,
      deltaDislikes = 0,
    } = body as {
      targetType: "thread" | "topic" | "topic-comment" | "reply";
      topicId?: string;
      commentId?: string;
      deltaLikes?: number;
      deltaDislikes?: number;
    };

    if (!targetType) {
      return NextResponse.json(
        { success: false, message: "targetType is required" },
        { status: 400 }
      );
    }

    const safeLikes = Math.max(-1, Math.min(1, Number(deltaLikes) || 0));
    const safeDislikes = Math.max(-1, Math.min(1, Number(deltaDislikes) || 0));

    // Topic & topic-comment votes persist directly in `forum_discussions`
    if (targetType === "topic" && topicId) {
      const updated = await voteDiscussion({
        id: topicId,
        deltaLikes: safeLikes,
        deltaDislikes: safeDislikes,
      });
      if (!updated) {
        return NextResponse.json(
          { success: false, message: "Topic not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, vote: updated });
    }

    if (targetType === "topic-comment" && commentId) {
      const updated = await voteDiscussion({
        id: commentId,
        deltaLikes: safeLikes,
        deltaDislikes: safeDislikes,
      });
      if (!updated) {
        return NextResponse.json(
          { success: false, message: "Comment not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, vote: updated });
    }

    // Main thread & general reply votes persist in `forum_threads`
    const { thread: ensured } = await ensureForumThreadForSlug(slug);
    if (!ensured) {
      return NextResponse.json(
        { success: false, message: "Discussion thread not found" },
        { status: 404 }
      );
    }

    const updated = await applyForumVote({
      slug,
      targetType,
      topicId,
      commentId,
      deltaLikes: safeLikes,
      deltaDislikes: safeDislikes,
    });

    return NextResponse.json({ success: true, thread: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save vote";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
