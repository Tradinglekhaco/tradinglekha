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
  const currency = params?.currency || "USD";

  if (!user) {
    redirect(`/auth/login?next=${encodeURIComponent(`/pricing/checkout?plan=${plan}&currency=${currency}`)}`);
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground w-8 h-8" /></div>}>
      <CheckoutClient user={user} />
    </Suspense>
  );
}
