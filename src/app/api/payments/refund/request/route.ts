import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Refund route has been purged. No refunds after payment." },
    { status: 404 }
  );
}

export async function GET() {
  return NextResponse.json(
    { error: "Refund route has been purged. No refunds after payment." },
    { status: 404 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { error: "Refund route has been purged. No refunds after payment." },
    { status: 404 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Refund route has been purged. No refunds after payment." },
    { status: 404 }
  );
}
