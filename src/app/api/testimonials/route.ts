import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { initialTestimonials } from "@/lib/testimonials-seed";

async function seedTestimonialsIfEmpty() {
  const count = await prisma.testimonial.count();
  if (count === 0) {
    await prisma.testimonial.createMany({
      data: initialTestimonials,
    });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "true";

    // Auto-seed if empty
    await seedTestimonialsIfEmpty().catch(() => {});

    const testimonials = await prisma.testimonial.findMany({
      where: includeAll ? {} : { isActive: true },
      orderBy: [
        { displayOrder: "asc" },
        { createdAt: "desc" },
      ],
    });

    if (testimonials.length === 0 && !includeAll) {
      return NextResponse.json(initialTestimonials, {
        headers: !includeAll
          ? { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" }
          : { "Cache-Control": "no-store" },
      });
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

    if (!name || !role || !desk || !quote) {
      return NextResponse.json(
        { error: "Name, role, desk, and quote are required." },
        { status: 400 }
      );
    }

    const created = await prisma.testimonial.create({
      data: {
        name: String(name).trim(),
        role: String(role).trim(),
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

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create testimonial:", error?.message);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
