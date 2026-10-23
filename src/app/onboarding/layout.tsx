import { Logo } from "@/components/logo";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LogoutButton } from "./logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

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
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] font-sans text-foreground selection:bg-emerald-500/30 overflow-x-hidden relative flex flex-col justify-between">
      {/* Background Grid Accent */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-[url('/grid.svg')] opacity-20" />

      {/* Floating Pill Navbar matching Landing & Pricing */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-[1200px] z-50 rounded-full border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shadow-sm flex items-center justify-between px-6 py-3.5">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-1 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <LogoutButton />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 flex flex-col pt-28 pb-12">
        {children}
      </main>

      {/* Footer */}
      <footer className="h-14 relative z-10 flex items-center justify-center border-t border-border/10 bg-card/20 backdrop-blur-md px-6">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <span>&copy; {new Date().getFullYear()}</span>
          <Logo className="h-4 w-auto grayscale opacity-50" />
          <span>Tradinglekha • All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
