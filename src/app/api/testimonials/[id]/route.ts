import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const {
      name,
      role,
      desk,
      quote,
      rating,
      category,
      metric,
      avatarSeed,
      isActive,
      displayOrder,
    } = body;

    const data: any = {};
    if (name !== undefined) data.name = String(name).trim();
    if (role !== undefined) data.role = String(role).trim();
    if (desk !== undefined) data.desk = String(desk).trim();
    if (quote !== undefined) data.quote = String(quote).trim();
    if (rating !== undefined) data.rating = Math.max(1, Math.min(5, Number(rating) || 5));
    if (category !== undefined) data.category = String(category).toLowerCase();
    if (metric !== undefined) data.metric = metric ? String(metric).trim() : null;
    if (avatarSeed !== undefined) data.avatarSeed = avatarSeed ? String(avatarSeed).trim() : null;
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (displayOrder !== undefined) data.displayOrder = Number(displayOrder);

    const updated = await prisma.testimonial.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Failed to update testimonial:", error?.message);
    return NextResponse.json(
      { error: error?.message || "Failed to update testimonial" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.testimonial.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error("Failed to delete testimonial:", error?.message);
    return NextResponse.json(
      { error: error?.message || "Failed to delete testimonial" },
      { status: 500 }
    );
  }
}
