import { Suspense } from "react";
import { CheckoutClient } from "./checkout-client";
import { Loader2 } from "lucide-react";
import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const user = await getUser();
  const plan = params?.plan || "pro";
  const cycle = params?.cycle;
  const currency = params?.currency || "USD";
  const promo = params?.promo;

  if (!user) {
    const query = new URLSearchParams();
    query.set("plan", plan);
    if (cycle) query.set("cycle", cycle);
    query.set("currency", currency);
    if (promo) query.set("promo", promo);
    redirect(`/auth/login?next=${encodeURIComponent(`/pricing/checkout?${query.toString()}`)}`);
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground w-8 h-8" /></div>}>
      <CheckoutClient user={user} />
    </Suspense>
  );
}
