import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { canAccessCoachComments, isAdmin } from "@/lib/permissions";
import { sendCoachCommentNotificationEmail } from "@/lib/email";
import { z } from "zod";

const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment is too long (max 2000 characters)"),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !canAccessCoachComments(currentUser)) {
    return NextResponse.json(
      { error: "Forbidden: Internal Coaches Comments are restricted to internal staff and coaches." },
      { status: 403 }
    );
  }

  const { slug } = await params;

  try {
    const profile = await db.athleteProfile.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!profile) {
      return NextResponse.json({ error: "Athlete profile not found" }, { status: 404 });
    }

    const comments = await db.coachComment.findMany({
      where: { athleteProfileId: profile.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        authorId: true,
        author: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, comments });
  } catch (error) {
    console.error("Error fetching coach comments:", error);
    return NextResponse.json({ error: "Failed to load coaches comments" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !canAccessCoachComments(currentUser)) {
    return NextResponse.json(
      { error: "Forbidden: Only internal staff and coaches can post in Coaches Comments." },
      { status: 403 }
    );
  }

  const { slug } = await params;

  try {
    const body = await req.json();
    const parsed = createCommentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid comment" },
        { status: 400 }
      );
    }

    const profile = await db.athleteProfile.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        user: {
          select: {
            name: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "Athlete profile not found" }, { status: 404 });
    }

    const created = await db.coachComment.create({
      data: {
        athleteProfileId: profile.id,
        authorId: currentUser.id,
        content: parsed.data.content,
      },
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        authorId: true,
        author: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            image: true,
          },
        },
      },
    });

    const athleteName =
      profile.user.name ||
      [profile.user.firstName, profile.user.lastName].filter(Boolean).join(" ").trim() ||
      profile.user.email;

    const commenterName =
      created.author.name ||
      [created.author.firstName, created.author.lastName].filter(Boolean).join(" ").trim() ||
      created.author.email;

    // Send email notification to connected admin/internal emails
    sendCoachCommentNotificationEmail({
      athleteName,
      athleteSlug: profile.slug,
      commenterName,
      commenterEmail: created.author.email,
      commenterRole: created.author.role,
      comment: created.content,
    }).catch((err) => {
      console.error("Background coach comment email error:", err);
    });

    return NextResponse.json({ success: true, comment: created }, { status: 201 });
  } catch (error) {
    console.error("Error posting coach comment:", error);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !canAccessCoachComments(currentUser)) {
    return NextResponse.json(
      { error: "Forbidden: Internal access required." },
      { status: 403 }
    );
  }

  const { slug } = await params;

  try {
    const { searchParams } = new URL(req.url);
    const commentId = searchParams.get("commentId");
    if (!commentId) {
      return NextResponse.json({ error: "commentId is required" }, { status: 400 });
    }

    const comment = await db.coachComment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        authorId: true,
        athleteProfile: { select: { slug: true } },
      },
    });

    if (!comment || comment.athleteProfile.slug !== slug) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (comment.authorId !== currentUser.id && !isAdmin(currentUser)) {
      return NextResponse.json(
        { error: "Forbidden: You can only delete your own comments." },
        { status: 403 }
      );
    }

    await db.coachComment.delete({ where: { id: commentId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting coach comment:", error);
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}

