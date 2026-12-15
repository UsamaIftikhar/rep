import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";
import { canAccessRecruitDatabase } from "@/lib/permissions";

export async function GET(req: Request) {
  const currentUser = await getAuthenticatedUser();
  const isPublicPreview = !currentUser;

  // Authenticated users: must be recruiter or admin
  if (currentUser && !canAccessRecruitDatabase(currentUser)) {
    return NextResponse.json(
      {
        error:
          "Access Denied: The recruit database is reserved for verified college recruiters and scouts. Recruits and coaches are not permitted.",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const sport = searchParams.get("sport") || "";
  const graduationYear = searchParams.get("graduationYear");
  const location = searchParams.get("location") || "";
  const state = searchParams.get("state") || "";
  const position = searchParams.get("position") || "";
  const level = searchParams.get("level") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = Math.min(50, parseInt(searchParams.get("limit") || "12", 10));
  const skip = (page - 1) * limit;

  const baseActiveUserWhere: Prisma.AthleteProfileWhereInput = {
    profileVisibility: true,
    user: {
      status: "ACTIVE",
      role: "ATHLETE",
      NOT: {
        AND: [
          {
            OR: [
              { purchases: { some: {} } },
              { entitlements: { some: { type: "COURSE" } } },
            ],
          },
          { subscriptions: { none: { status: "active" } } },
          { entitlements: { none: { type: { in: ["ACADEMY", "ELITE_PACIFIC"] } } } },
        ],
      },
    },
  };

  const where: Prisma.AthleteProfileWhereInput = {
    ...baseActiveUserWhere,
  };

  if (q.trim()) {
    where.OR = [
      { user: { name: { contains: q, mode: "insensitive" as const } } },
      { user: { firstName: { contains: q, mode: "insensitive" as const } } },
      { user: { lastName: { contains: q, mode: "insensitive" as const } } },
      { schoolClub: { contains: q, mode: "insensitive" as const } },
      { sport: { contains: q, mode: "insensitive" as const } },
      { position: { contains: q, mode: "insensitive" as const } },
    ];
  }

  if (sport && sport !== "all") {
    where.sport = { equals: sport, mode: "insensitive" as const };
  }

  if (graduationYear) {
    const year = parseInt(graduationYear, 10);
    if (!isNaN(year)) {
      where.graduationYear = year;
    }
  }

  if (location) {
    where.location = { contains: location, mode: "insensitive" as const };
  }

  if (state) {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { state: { equals: state, mode: "insensitive" as const } },
          { location: { contains: state, mode: "insensitive" as const } },
        ],
      },
    ];
  }

  if (position) {
    where.position = { contains: position, mode: "insensitive" as const };
  }

  if (level) {
    const levelKeywords: Record<string, string[]> = {
      power_4: ["power_4", "power 4", "power4", "p4", "sec", "big ten", "big 12", "acc"],
      division_1: ["division_1", "division 1", "division i", "d1", "fbs", "fcs"],
      division_2: ["division_2", "division 2", "division ii", "d2"],
      division_3: ["division_3", "division 3", "division iii", "d3"],
      juco: ["juco", "junior college", "njcaa"],
      hbcu: ["hbcu", "swac", "meac"],
      naia: ["naia"],
    };

    const keywords = levelKeywords[level] || [level];
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { potentialDivision: { equals: level, mode: "insensitive" as const } },
          ...keywords.flatMap((kw) => [
            { schoolClub: { contains: kw, mode: "insensitive" as const } },
            { bio: { contains: kw, mode: "insensitive" as const } },
            { adminNotes: { contains: kw, mode: "insensitive" as const } },
            { potentialDivision: { contains: kw, mode: "insensitive" as const } },
          ]),
        ],
      },
    ];
  }

  const athleteType = searchParams.get("athleteType") || searchParams.get("region") || "";

  if (athleteType === "international") {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        OR: [
          { user: { entitlements: { some: { type: "ELITE_PACIFIC" } } } },
          { location: { contains: "Australia", mode: "insensitive" } },
          { location: { contains: "New Zealand", mode: "insensitive" } },
          { location: { contains: "Pacific", mode: "insensitive" } },
          { location: { contains: "International", mode: "insensitive" } },
          { location: { contains: "Sydney", mode: "insensitive" } },
          { location: { contains: "Melbourne", mode: "insensitive" } },
          { location: { contains: "Brisbane", mode: "insensitive" } },
          { location: { contains: "Auckland", mode: "insensitive" } },
        ],
      },
    ];
  } else if (athleteType === "us") {
    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      {
        NOT: {
          OR: [
            { user: { entitlements: { some: { type: "ELITE_PACIFIC" } } } },
            { location: { contains: "Australia", mode: "insensitive" } },
            { location: { contains: "New Zealand", mode: "insensitive" } },
            { location: { contains: "Pacific", mode: "insensitive" } },
          ],
        },
      },
    ];
  }

  const orderBy: Prisma.AthleteProfileOrderByWithRelationInput =
    sort === "grad_asc"
      ? { graduationYear: "asc" }
      : sort === "grad_desc"
      ? { graduationYear: "desc" }
      : sort === "completeness"
      ? { profileCompleteness: "desc" }
      : { createdAt: "desc" };

  const [athletes, total, groupedSports] = await Promise.all([
    db.athleteProfile.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      select: {
        id: true,
        slug: true,
        schoolClub: true,
        graduationYear: true,
        location: true,
        state: true,
        sport: true,
        position: true,
        bio: true,
        profilePhoto: true,
        xUrl: true,
        instagramUrl: true,
        collegeOffers: true,
        height: true,
        weight: true,
        gpa: true,
        highlightVideoUrl: true,
        ratingSpeed: true,
        ratingExplosiveness: true,
        ratingAgility: true,
        ratingStrength: true,
        ratingToughness: true,
        ratingProduction: true,
        ratingTechnique: true,
        profileCompleteness: true,
        potentialDivision: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            name: true,
            image: true,
            entitlements: {
              select: {
                type: true,
              },
            },
            badges: {
              select: {
                badge: {
                  select: {
                    title: true,
                    key: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    db.athleteProfile.count({ where }),
    db.athleteProfile.groupBy({
      by: ["sport"],
      where: baseActiveUserWhere,
      _count: { _all: true },
    }),
  ]);

  const sportCounts: Record<string, number> = {};
  for (const row of groupedSports) {
    const key = (row.sport || "other").toLowerCase();
    sportCounts[key] = (sportCounts[key] || 0) + row._count._all;
  }

  // Public preview: return limited athlete fields (no bio, no metrics)
  if (isPublicPreview) {
    return NextResponse.json({
      athletes: athletes.map((a: any) => ({
        id: a.id,
        slug: a.slug,
        sport: a.sport,
        position: a.position,
        schoolClub: a.schoolClub,
        graduationYear: a.graduationYear,
        location: a.location,
        state: a.state,
        profilePhoto: a.profilePhoto,
        potentialDivision: a.potentialDivision,
        user: {
          id: a.user.id,
          firstName: a.user.firstName,
          lastName: a.user.lastName,
          name: a.user.name,
          badges: a.user.badges,
        },
      })),
      sportCounts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      isPublicPreview: true,
    });
  }

  return NextResponse.json({
    athletes,
    sportCounts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
    isPublicPreview: false,
  });
}
