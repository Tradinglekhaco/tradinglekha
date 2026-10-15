import { Logo } from "@/components/logo";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LogoutButton } from "./logout-button";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  
  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-background relative selection:bg-emerald-500/30 overflow-hidden">
      {/* Top Navbar */}
      <header className="absolute top-0 left-0 right-0 h-20 flex items-center justify-between px-8 z-50">
        <Link href="/">
          <Logo className="h-8 md:h-12 w-auto" />
        </Link>
        <LogoutButton />
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {children}
      </main>

      {/* Premium Footer */}
      <footer className="h-16 flex items-center justify-center border-t border-border/10 bg-card/30 backdrop-blur-md px-6 z-50">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <span>&copy; {new Date().getFullYear()}</span>
          <Logo className="h-4 w-auto grayscale opacity-50" />
          <span>All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
