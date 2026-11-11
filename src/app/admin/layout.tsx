'use client';

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Users, 
  Flag, 
  ArrowLeft, 
  Receipt, 
  Trophy, 
  Menu, 
  X,
  ShieldAlert,
  Activity,
  Search,
  Bell,
  MessageSquareQuote
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoLink } from "@/components/logo";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/admin", icon: <LayoutDashboard size={16} />, label: "Overview" },
    { href: "/admin/users", icon: <Users size={16} />, label: "Users & Access" },
    { href: "/admin/subscriptions", icon: <Receipt size={16} />, label: "Subscriptions & Billing" },
    { href: "/admin/flagged", icon: <Flag size={16} />, label: "Flagged Trades" },
    { href: "/admin/leaderboard", icon: <Trophy size={16} />, label: "Leaderboard & Scoring" },
    { href: "/admin/testimonials", icon: <MessageSquareQuote size={16} />, label: "Testimonials" },
  ];

  return (
    <div className="bg-background text-foreground min-h-screen w-full font-sans transition-colors duration-200 flex flex-col md:flex-row">
      {/* Mobile Header Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-16 border-b border-border bg-card/95 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <LogoLink />
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 uppercase tracking-wider">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 bottom-0 z-40 w-64 flex-col border-r border-border bg-card transition-transform duration-300 ${
          isMobileMenuOpen ? "flex translate-x-0" : "hidden md:flex"
        }`}
      >
        {/* Brand & Admin Badge */}
        <div className="h-16 px-5 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <LogoLink />
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/25 tracking-wider uppercase">
              Control
            </span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden text-muted-foreground p-1"
          >
            <X size={18} />
          </button>
        </div>

        {/* System Telemetry Pulse */}
        <div className="px-4 py-3 border-b border-border/40 bg-muted/20">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              API Cluster
            </span>
            <span className="font-mono text-[11px] text-emerald-500 font-semibold">99.98% OK</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom App Exit */}
        <div className="p-4 border-t border-border/60 space-y-2 shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl transition-colors"
          >
            <span className="flex items-center gap-2">
              <ArrowLeft size={14} />
              Return to Trader App
            </span>
            <span className="text-[10px] font-mono opacity-60">Esc</span>
          </Link>
        </div>
      </aside>

      {/* Main Panel Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Desktop Bar */}
        <header className="hidden md:flex h-16 items-center justify-between px-8 border-b border-border/60 bg-card/60 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Admin Portal</span>
            <span>/</span>
            <span className="capitalize">{pathname.replace("/admin/", "").replace("/admin", "Overview")}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs font-mono border border-border">
              <ShieldAlert size={13} className="text-amber-500" />
              <span className="font-semibold text-foreground">SuperAdmin</span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        {/* Page Canvas */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
