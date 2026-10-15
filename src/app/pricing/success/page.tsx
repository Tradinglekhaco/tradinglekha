"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";

export default function SuccessPage() {
  const router = useRouter();

  useEffect(() => {
    // Set a cookie so the demo flow acts as if the user is Pro
    document.cookie = "mock_pro=true; path=/; max-age=86400"; // 1 day
    
    const timeout = setTimeout(() => {
      router.push("/dashboard");
    }, 3000);

    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        transition={{ type: "spring", bounce: 0.5 }}
        className="flex flex-col items-center"
      >
        <CheckCircle2 className="w-24 h-24 text-emerald-500 mb-6" />
        <h1 className="text-4xl font-bold text-foreground mb-4">Payment Successful!</h1>
        <p className="text-lg text-muted-foreground mb-8 max-w-md">
          Welcome to Tradinglekha Pro. Your account has been upgraded and your features are now unlocked.
        </p>
        <div className="flex items-center gap-3 text-sm text-muted-foreground bg-secondary/50 px-4 py-2 rounded-full">
          <Loader2 className="w-4 h-4 animate-spin" />
          Preparing your dashboard...
        </div>
      </motion.div>
    </div>
  );
}
