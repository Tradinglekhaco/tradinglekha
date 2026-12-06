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
    <div className="min-h-[100dvh] bg-[#F3F1EC] dark:bg-[#0B0B0E] font-sans text-foreground selection:bg-emerald-500/30 overflow-x-hidden relative flex flex-col">
      {/* Desktop Floating Controls (hidden on mobile for full-screen story UI) */}
      <header className="hidden sm:flex fixed top-5 left-1/2 -translate-x-1/2 w-[95%] max-w-[1100px] z-50 rounded-full border border-black/8 dark:border-white/10 bg-white dark:bg-zinc-950 shadow-sm items-center justify-between px-5 py-1.5">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 flex items-center ml-1">
          <Logo className="h-10 md:h-11 w-auto object-contain" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LogoutButton />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 flex flex-col sm:pt-16">
        {children}
      </main>
    </div>
  );
}
