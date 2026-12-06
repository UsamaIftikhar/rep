import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { UserRole, UserStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const users = await db.user.findMany({
      where: {
        role: UserRole.SALESPERSON,
        status: UserStatus.ACTIVE,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
      },
    });

    const salespeople = users.map((u) => ({
      id: u.id,
      name:
        u.name?.trim() ||
        [u.firstName, u.lastName].filter(Boolean).join(" ").trim() ||
        "Sales Rep",
    }));

    return NextResponse.json({ success: true, salespeople });
  } catch (error) {
    console.error("Error fetching salespeople:", error);
    return NextResponse.json({ error: "Failed to fetch salespeople" }, { status: 500 });
  }
}
