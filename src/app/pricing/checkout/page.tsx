import { Suspense } from "react";
import { CheckoutClient } from "./checkout-client";
import { Loader2 } from "lucide-react";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground w-8 h-8" /></div>}>
      <CheckoutClient />
    </Suspense>
  );
}
