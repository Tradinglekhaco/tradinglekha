import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { initialTestimonials } from "@/lib/testimonials-seed";

let cachedActiveTestimonials: { data: any[]; expiresAt: number } | null = null;
const TESTIMONIALS_CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "true";

    if (!includeAll && cachedActiveTestimonials && Date.now() < cachedActiveTestimonials.expiresAt) {
      return NextResponse.json(cachedActiveTestimonials.data, {
        headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
      });
    }

    let testimonials = await prisma.testimonial.findMany({
      where: includeAll ? {} : { isActive: true },
      orderBy: [
        { displayOrder: "asc" },
        { createdAt: "desc" },
      ],
    });

    if (testimonials.length === 0) {
      const count = await prisma.testimonial.count().catch(() => 1);
      if (count === 0) {
        await prisma.testimonial.createMany({ data: initialTestimonials }).catch(() => {});
        testimonials = await prisma.testimonial.findMany({
          where: includeAll ? {} : { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        });
      }
    }

    if (testimonials.length === 0 && !includeAll) {
      return NextResponse.json(initialTestimonials, {
        headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
      });
    }

    if (!includeAll) {
      cachedActiveTestimonials = {
        data: testimonials,
        expiresAt: Date.now() + TESTIMONIALS_CACHE_TTL_MS,
      };
    }

    return NextResponse.json(testimonials, {
      headers: !includeAll
        ? { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" }
        : { "Cache-Control": "no-store" },
    });
  } catch (error: any) {
    console.error("Failed to fetch testimonials:", error?.message);
    // Graceful fallback to initial testimonials in case of DB glitch
    return NextResponse.json(initialTestimonials);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      role,
      desk,
      quote,
      rating = 5,
      category = "fo",
      metric,
      avatarSeed,
      isActive = true,
      displayOrder = 0,
    } = body;

    if (!name || !desk || !quote) {
      return NextResponse.json(
        { error: "Name, source/desk, and quote are required." },
        { status: 400 }
      );
    }

    const created = await prisma.testimonial.create({
      data: {
        name: String(name).trim(),
        role: role ? String(role).trim() : "",
        desk: String(desk).trim(),
        quote: String(quote).trim(),
        rating: Math.max(1, Math.min(5, Number(rating) || 5)),
        category: String(category).toLowerCase(),
        metric: metric ? String(metric).trim() : null,
        avatarSeed: avatarSeed ? String(avatarSeed).trim() : String(name).trim(),
        isActive: Boolean(isActive),
        displayOrder: Number(displayOrder) || 0,
      },
    });

    cachedActiveTestimonials = null;
    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create testimonial:", error?.message);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
