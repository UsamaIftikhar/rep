import { NextResponse } from "next/server";
import { getAuthenticatedUser, hashPassword } from "@/lib/auth";
import { isAdmin } from "@/lib/permissions";
import { db } from "@/lib/db";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import crypto from "crypto";

const createSalespersonSchema = z.object({
  name: z.string().trim().min(2, "Salesperson name must be at least 2 characters").max(100),
  email: z.string().trim().email("Invalid email address").optional().or(z.literal("")),
});

export async function GET() {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !isAdmin(currentUser)) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const reps = await db.user.findMany({
      where: { role: UserRole.SALESPERSON },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            referredUsers: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, salespeople: reps });
  } catch (error) {
    console.error("Error fetching admin salespeople:", error);
    return NextResponse.json({ error: "Failed to fetch salespeople" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !isAdmin(currentUser)) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createSalespersonSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const fullName = parsed.data.name.trim();
    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts[0] || fullName;
    const lastName = nameParts.slice(1).join(" ") || null;

    let email = parsed.data.email?.toLowerCase().trim();
    if (!email) {
      const slug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
      const suffix = crypto.randomBytes(3).toString("hex");
      email = `${slug || "rep"}.${suffix}@rep1exposure.com`;
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role === UserRole.SALESPERSON) {
        return NextResponse.json(
          { error: "A sales rep with this email already exists." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "A user with this email already exists. Change their role in Manage Users instead." },
        { status: 400 }
      );
    }

    const randomPassword = crypto.randomBytes(16).toString("hex");
    const passwordHash = await hashPassword(randomPassword);

    const newRep = await db.user.create({
      data: {
        email,
        name: fullName,
        firstName,
        lastName,
        passwordHash,
        role: UserRole.SALESPERSON,
        status: "ACTIVE",
        emailVerified: new Date(),
      },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            referredUsers: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, salesperson: newRep });
  } catch (error) {
    console.error("Error creating salesperson:", error);
    return NextResponse.json({ error: "Failed to add sales rep" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser || !isAdmin(currentUser)) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) {
      return NextResponse.json({ error: "Salesperson ID is required" }, { status: 400 });
    }

    const target = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true, name: true, firstName: true, lastName: true, email: true },
    });

    if (!target) {
      return NextResponse.json({ error: "Salesperson not found" }, { status: 404 });
    }

    if (target.role !== UserRole.SALESPERSON) {
      return NextResponse.json(
        { error: "Selected user is not a Sales Rep." },
        { status: 400 }
      );
    }

    const repDisplayName =
      target.name ||
      [target.firstName, target.lastName].filter(Boolean).join(" ").trim() ||
      target.email;

    // Preserve referral attribution text on existing signups and clear FK before deletion
    await db.user.updateMany({
      where: { salespersonId: id },
      data: {
        salespersonId: null,
        otherAttribution: repDisplayName,
      },
    });

    await db.user.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting salesperson:", error);
    return NextResponse.json({ error: "Failed to remove sales rep" }, { status: 500 });
  }
}

