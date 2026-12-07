import { NextRequest, NextResponse } from "next/server";
import { validatePromoCode } from "@/lib/promo-codes";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const result = await validatePromoCode(body.code, {
      plan: body.plan,
      cycle: body.cycle,
    });

    if (!result.valid || !result.promo) {
      return NextResponse.json({ valid: false, error: result.error || "Invalid promo code." }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      code: result.promo.code,
      discountType: result.promo.discountType || "percent",
      discountPercent: result.promo.discountPercent,
      discountAmountInr: result.promo.discountAmountInr || 0,
      assignedTo: result.promo.assignedTo,
      applicablePlans: result.promo.applicablePlans || ["all"],
    });
  } catch (err: any) {
    return NextResponse.json({ valid: false, error: err?.message || "Validation failed" }, { status: 500 });
  }
}
