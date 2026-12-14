import { NextResponse } from "next/server";
import { UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { hashPassword, createSessionToken, setSessionCookie } from "@/lib/auth";
import { signUpSchema } from "@/lib/validation";
import { sendNewUserRegistrationEmail } from "@/lib/email";
import { createStripeCheckoutSession } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = signUpSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const {
      email,
      password,
      firstName,
      lastName,
      role,
      schoolClub,
      graduationYear,
      location,
      sport,
      position,
      attributionSource,
      salespersonId,
      otherAttribution,
    } = result.data;

    const planType: "US_ATHLETE" | "INTERNATIONAL" | "COURSE" | "RECRUITER" | "COACHES" =
      body.planType === "coaches" || body.planType === "COACHES"
        ? "COACHES"
        : body.planType === "recruiter" || body.planType === "RECRUITER"
        ? "RECRUITER"
        : body.planType === "international" || body.planType === "INTERNATIONAL"
        ? "INTERNATIONAL"
        : body.planType === "course" || body.planType === "COURSE"
        ? "COURSE"
        : "US_ATHLETE";

    const userRole =
      planType === "COACHES"
        ? "COACHES_ACADEMY_MEMBER"
        : planType === "RECRUITER"
        ? "RECRUITER"
        : (role || "ATHLETE");

    const courseId = body.courseId;
    const callbackUrl = body.callbackUrl;

    // Normalize attribution source to Prisma AttributionSource enum
    let finalAttributionSource: "SALESPERSON" | "SOCIAL_MEDIA" | null = null;
    let finalSalespersonId: string | null = salespersonId || null;
    let finalOtherAttribution: string | null = otherAttribution || null;

    if (attributionSource) {
      if (attributionSource === "SALESPERSON" || finalSalespersonId) {
        finalAttributionSource = "SALESPERSON";
        if (finalSalespersonId) {
          const validSp = await db.user.findFirst({
            where: { id: finalSalespersonId, role: "SALESPERSON" },
            select: { id: true },
          });
          if (!validSp) {
            finalSalespersonId = null;
          }
        }
      } else {
        // Dynamic lookup in case a salesperson name was passed directly
        const matchedSp = await db.user.findFirst({
          where: {
            role: "SALESPERSON",
            OR: [
              { name: { equals: attributionSource, mode: "insensitive" } },
              { name: { contains: attributionSource, mode: "insensitive" } },
            ],
          },
          select: { id: true },
        });

        if (matchedSp) {
          finalAttributionSource = "SALESPERSON";
          finalSalespersonId = matchedSp.id;
        } else {
          finalAttributionSource = "SOCIAL_MEDIA";
          if (attributionSource !== "SOCIAL_MEDIA") {
            finalOtherAttribution = finalOtherAttribution
              ? `${attributionSource} - ${finalOtherAttribution}`
              : attributionSource;
          }
        }
      }
    }

    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      if (existingUser.status === "PENDING_PAYMENT") {
        if (planType === "RECRUITER") {
          const activatedUser = await db.user.update({
            where: { id: existingUser.id },
            data: { status: UserStatus.ACTIVE, role: "RECRUITER" },
            select: {
              id: true,
              email: true,
              name: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          });

          const existingEnt = await db.entitlement.findFirst({
            where: { userId: activatedUser.id, type: "ACADEMY", revokedAt: null },
          });
          if (!existingEnt) {
            await db.entitlement.create({
              data: { userId: activatedUser.id, type: "ACADEMY", source: "SYSTEM" },
            });
          }

          const token = await createSessionToken(activatedUser);
          await setSessionCookie(token);

          return NextResponse.json({
            success: true,
            user: activatedUser,
            redirectUrl: callbackUrl || "/recruiting/search",
            requiresPayment: false,
          });
        }

        // Allow user to complete checkout if previous signup was left unpaid
        const origin = req.headers.get("origin") || "http://localhost:3000";
        const session = await createStripeCheckoutSession({
          userId: existingUser.id,
          userEmail: existingUser.email,
          type: planType,
          courseId,
          origin,
          callbackUrl,
        });

        return NextResponse.json({
          success: true,
          user: existingUser,
          checkoutUrl: session.url,
          requiresPayment: true,
        });
      }

      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const fullName = `${firstName} ${lastName}`.trim();
    const slugBase = `${firstName}-${lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const uniqueSlug = `${slugBase}-${Date.now().toString(36)}`;
    const isFreeRecruiter = planType === "RECRUITER";

    // Create user (ACTIVE immediately for free recruiter signups, PENDING_PAYMENT for paid tiers)
    const user = await db.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        name: fullName,
        role: userRole,
        status: isFreeRecruiter ? UserStatus.ACTIVE : UserStatus.PENDING_PAYMENT,
        attributionSource: finalAttributionSource || undefined,
        salespersonId: finalSalespersonId || undefined,
        otherAttribution: finalOtherAttribution || undefined,
        ...(userRole === "ATHLETE"
          ? {
              athleteProfile: {
                create: {
                  slug: uniqueSlug,
                  schoolClub,
                  graduationYear,
                  location,
                  sport,
                  position,
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
      },
    });

    // Send email alert to jrmarvinconstant@gmail.com
    sendNewUserRegistrationEmail({
      name: user.name || fullName,
      email: user.email,
      role: user.role,
      firstName: user.firstName || firstName,
      lastName: user.lastName || lastName,
      sport,
      position,
      schoolClub,
      graduationYear,
      location,
    }).catch((err) => {
      console.error("Background email sending error:", err);
    });

    // Free Recruiter Signup: activate immediately without Stripe checkout
    if (isFreeRecruiter) {
      await db.entitlement.create({
        data: {
          userId: user.id,
          type: "ACADEMY",
          source: "SYSTEM",
        },
      });

      const sessionUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      };
      const token = await createSessionToken(sessionUser);
      await setSessionCookie(token);

      return NextResponse.json({
        success: true,
        user: sessionUser,
        redirectUrl: callbackUrl || "/recruiting/search",
        requiresPayment: false,
      });
    }

    // Mandatory Stripe Checkout URL creation for paid tiers
    const origin = req.headers.get("origin") || "http://localhost:3000";
    const session = await createStripeCheckoutSession({
      userId: user.id,
      userEmail: user.email,
      type: planType,
      courseId,
      origin,
      callbackUrl,
    });

    return NextResponse.json({
      success: true,
      user,
      checkoutUrl: session.url,
      requiresPayment: true,
    });
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during signup" },
      { status: 500 }
    );
  }
}


