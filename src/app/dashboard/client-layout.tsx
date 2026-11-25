"use client";
import { useState, useEffect } from "react";
import { Inter } from "next/font/google";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Calendar as CalendarIcon,
  BarChart3,
  BrainCircuit,
  Link2,
  Settings,
  Plus,
  Search,
  Bell,
  Menu,
  X,
  Trophy,
  Target,
  ChevronLeft,
  Zap,
  User,
  ChevronRight,
  GraduationCap, // <-- ADD THIS ICON
  PlayCircle,
  Sparkles,
  HelpCircle,
  Image as ImageIcon,
  FileText,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoLink } from "@/components/logo";
import { LogTradeModal } from "@/components/log-trade-modal";
import { AccountSwitcher } from "@/components/account-switcher";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Input } from "@/components/base/input/input";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "react-aria-components";
import { performLogout } from "@/lib/auth-client";
import { setCacheUserId } from "@/lib/client-cache";
import { EmailVerificationBanner } from "@/components/email-verification-banner";
import { MoodCheckinModal } from "@/components/mood-checkin-modal";
import { DailyLossAlertBanner } from "@/components/daily-loss-alert-banner";
import { ShareStatsCardButton } from "@/components/share-stats-card-modal";
import { syncDominantCurrency } from "@/lib/currency";
import { MobileTopBar } from "@/components/mobile/mobile-top-bar";
import { MobileDrawer } from "@/components/mobile/mobile-drawer";
import { FloatingActionButton } from "@/components/mobile/floating-action-btn";
import { playSound } from "@/lib/sound";
import { useNotifications, formatRelativeTime } from "@/lib/notifications";

const inter = Inter({ subsets: ["latin"] });

export function DashboardClientLayout({
  children,
  user,
}: Readonly<{
  children: React.ReactNode;
  user: any;
}>) {
  const pathname = usePathname();
  const [optimisticPath, setOptimisticPath] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogTradeModalOpen, setIsLogTradeModalOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [greeting, setGreeting] = useState("Welcome");
  const [currentAvatar, setCurrentAvatar] = useState(user?.avatarUrl);
  const { notifications, unreadCount, markAllAsRead, clearAll } = useNotifications();

  useEffect(() => {
    setOptimisticPath(null);
  }, [pathname]);

  useEffect(() => {
    syncDominantCurrency();
  }, []);

  useEffect(() => {
    setCurrentAvatar(user?.avatarUrl);
    if (typeof window !== "undefined" && user) {
      if (user.id) {
        setCacheUserId(user.id);
      }
      const tier = (user.tier || user.plan || (user.isPremium ? "premium" : user.isPro ? "pro" : "basic")).toLowerCase();
      localStorage.setItem("tradinglekha_tier", tier);
      try {
        localStorage.setItem("tradinglekha_user", JSON.stringify({
          ...user,
          tier,
          plan: tier.toUpperCase(),
        }));
      } catch {}
    }
  }, [user?.id, user?.avatarUrl, user?.tier, user?.plan, user?.isPremium, user?.isPro]);

  useEffect(() => {
    const onProfileUpdated = (e: any) => {
      if (e.detail?.avatarUrl) {
        setCurrentAvatar(e.detail.avatarUrl);
      }
    };
    window.addEventListener("userProfileUpdated", onProfileUpdated);
    return () => window.removeEventListener("userProfileUpdated", onProfileUpdated);
  }, []);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const firstName = user?.fullName?.split(" ")[0] || "Trader";
  const activeRoute = optimisticPath ?? pathname;

  const navSections = [
    {
      title: "Dashboard",
      items: [
        {
          href: "/dashboard",
          icon: <LayoutDashboard size={16} />,
          label: "Dashboard",
          active: activeRoute === "/dashboard",
        },
        {
          href: "/dashboard/analytics",
          icon: <BarChart3 size={16} />,
          label: "Analytics",
          active: activeRoute === "/dashboard/analytics",
        },
        {
          href: "/dashboard/calendar",
          icon: <CalendarIcon size={16} />,
          label: "Calendar",
          active: activeRoute === "/dashboard/calendar",
        },
      ],
    },
    {
      title: "Trading",
      items: [
        {
          href: "/dashboard/journal",
          icon: <BookOpen size={16} />,
          label: "Trade Logs",
          active: activeRoute === "/dashboard/journal",
        },
        {
          href: "/dashboard/playbook",
          icon: <BookOpen size={16} />,
          label: "Playbook",
          active: activeRoute === "/dashboard/playbook",
          isProFeature: true,
        },
        {
          href: "/dashboard/notes",
          icon: <FileText size={16} />,
          label: "Study",
          active: activeRoute === "/dashboard/notes",
        },
        {
          href: "/dashboard/screenshots",
          icon: <ImageIcon size={16} />,
          label: "Screenshots",
          active: activeRoute === "/dashboard/screenshots",
        },
        {
          href: "/dashboard/replay",
          icon: <PlayCircle size={16} />,
          label: "Trade Replay",
          active: activeRoute === "/dashboard/replay",
          badge: "SOON",
        },
      ],
    },
    {
      title: "Performance",
      items: [
        {
          href: "/dashboard/discipline-board",
          icon: <Target size={16} />,
          label: "Discipline Board",
          active: activeRoute === "/dashboard/discipline-board",
          isProFeature: true,
        },
        {
          href: "/dashboard/leaderboard",
          icon: <Trophy size={16} />,
          label: "Leaderboard",
          active: activeRoute === "/dashboard/leaderboard",
        },
        {
          href: "/dashboard/coach",
          icon: <GraduationCap size={16} />,
          label: "Coach",
          active: activeRoute === "/dashboard/coach",
          badge: "SOON",
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          href: "/dashboard/settings",
          icon: <Settings size={16} />,
          label: "Settings & Profile",
          active: activeRoute === "/dashboard/settings",
        },
      ],
    },
  ];

  const NavLinks = ({ collapsed = false }: { collapsed?: boolean }) => (
    <div className="space-y-4 pb-2">
      {navSections.map((section, idx) => (
        <div key={section.title} className="space-y-1">
          {collapsed ? (
            idx > 0 && <div className="my-2 border-t border-border/50 mx-1" />
          ) : (
            <div className="px-3 pt-1 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
              {section.title}
            </div>
          )}
          {section.items.map((item) => (
            <NavItem
              key={item.href}
              isCollapsed={collapsed}
              href={item.href}
              icon={item.icon}
              label={item.label}
              active={item.active}
              onClick={() => {
                setOptimisticPath(item.href);
                setIsMobileMenuOpen(false);
              }}
              isProFeature={item.isProFeature}
              badge={item.badge}
            />
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div className="bg-background text-foreground h-screen w-full font-sans transition-colors duration-300">
      <div className="flex h-screen overflow-hidden">
        
          {/* Desktop Sidebar */}
          <aside className={`flex-col hidden md:flex border-r border-border bg-background z-20 shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${isCollapsed ? 'w-[80px]' : 'w-[230px]'}`}>
            <div className={`pt-6 pb-4 flex flex-col transition-all duration-300 ease-in-out ${isCollapsed ? 'items-center px-4' : 'px-3'}`}>
              <LogoLink isCollapsed={isCollapsed} />
            </div>

            <nav
              className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar"
              data-lenis-prevent="true"
            >
              <NavLinks collapsed={isCollapsed} />
            </nav>

            <div className="p-4 border-t border-border bg-secondary/50 flex flex-col gap-3">
              {!isCollapsed ? (
                <LogTradeModal />
              ) : (
                <LogTradeModal customTrigger={
                  <button className="flex items-center justify-center p-2 rounded-md bg-[#2E5D9F] text-white hover:opacity-90 transition-opacity w-full" title="Log Trade">
                    <Plus size={20} />
                  </button>
                } />
              )}
              <div className="flex items-center justify-between gap-2 px-1">
                {!isCollapsed && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-[11px] text-muted-foreground uppercase font-mono font-medium tracking-wider">
                      PLAN
                    </span>
                    <PlanBadge plan={user?.tier} />
                  </div>
                )}
                <button 
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  className={`flex items-center justify-center p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors ${isCollapsed ? 'w-full' : 'ml-auto'}`}
                  title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                >
                  {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>
              </div>
            </div>
          </aside>


        {/* Mobile Slide-out Drawer */}
        <MobileDrawer
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          user={user}
          onOpenLogTrade={() => {
            setIsMobileMenuOpen(false);
            setIsLogTradeModalOpen(true);
          }}
        />

        {/* Main Content */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col relative z-10 overflow-hidden bg-background">

          {/* Mobile Topbar */}
          <MobileTopBar
            isDrawerOpen={isMobileMenuOpen}
            onToggleDrawer={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            onOpenLogTrade={() => setIsLogTradeModalOpen(true)}
            user={user}
            currentAvatar={currentAvatar}
          />

          {/* Desktop Topbar */}
          <header className="h-16 hidden md:flex items-center justify-between px-4 md:px-8 border-b border-border bg-background/60 backdrop-blur-xl relative z-30">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="md:hidden p-2 -ml-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Menu size={20} />
              </button>

              <div className="flex items-center gap-2.5">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground tracking-tight" suppressHydrationWarning>
                      {greeting}, {firstName}
                    </span>
                    <PlanBadge plan={user?.tier} size="sm" />
                  </div>
                  <span className="text-[11px] text-muted-foreground hidden lg:inline">
                    Disciplined execution &amp; risk management
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 md:gap-6 relative">
              <div className="hidden lg:block">
                <AccountSwitcher isPro={user?.isPro} tier={user?.tier} />
              </div>
              <div className="hidden lg:block h-4 w-px bg-border"></div>

              <div className="flex items-center gap-3 md:gap-4 relative">
                <ShareStatsCardButton user={user} />

                <Link
                  href="/dashboard/support"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  title="Help & Support Desk"
                >
                  <HelpCircle size={18} />
                </Link>

                <ThemeToggle />

                {/* Real Action-Driven Notifications */}
                <Dropdown.Root>
                  <Button className="relative p-1 text-muted-foreground hover:text-foreground transition-colors outline-none cursor-pointer bg-transparent border-none">
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-rose-500 rounded-full border border-card" />
                    )}
                  </Button>
                  <Dropdown.Popover className="w-80 p-0 bg-card rounded-xl shadow-lg border border-border z-50">
                    <div className="p-3 border-b border-border flex justify-between items-center bg-card rounded-t-xl">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {notifications.length > 0 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => markAllAsRead()}
                            className="text-[11px] text-primary cursor-pointer hover:underline bg-transparent border-none p-0 font-medium"
                          >
                            Mark read
                          </button>
                          <span className="text-muted-foreground/40">•</span>
                          <button
                            type="button"
                            onClick={() => clearAll()}
                            className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground hover:underline bg-transparent border-none p-0"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                    <div
                      className="p-2 bg-card rounded-b-xl max-h-72 overflow-y-auto custom-scrollbar space-y-1"
                      data-lenis-prevent="true"
                    >
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-muted-foreground">
                          No notifications yet
                        </div>
                      ) : (
                        notifications.slice(0, 15).map((n) => {
                          const content = (
                            <div
                              key={n.id}
                              className={`p-2.5 rounded-lg border transition-colors ${
                                n.read
                                  ? "bg-transparent border-transparent hover:bg-secondary/40"
                                  : "bg-primary/[0.04] border-primary/20 hover:bg-primary/[0.08]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-foreground leading-tight flex items-center gap-1.5">
                                  {n.type === "blog" && (
                                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                      Blog
                                    </span>
                                  )}
                                  {n.title}
                                </p>
                                <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 font-mono">
                                  {formatRelativeTime(n.timestamp)}
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                {n.message}
                              </p>
                              {n.link && (
                                <span className="text-[10px] font-semibold text-primary inline-flex items-center gap-1 mt-1 hover:underline">
                                  Read Article →
                                </span>
                              )}
                            </div>
                          );

                          return n.link ? (
                            <a
                              key={n.id}
                              href={n.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block no-underline"
                            >
                              {content}
                            </a>
                          ) : (
                            <div key={n.id}>{content}</div>
                          );
                        })
                      )}
                    </div>
                  </Dropdown.Popover>
                </Dropdown.Root>

                {/* Profile */}
                <Dropdown.Root>
                  <Button className="outline-none cursor-pointer border-none bg-transparent p-0 focus:outline-none">
                    <PlanAvatarRing plan={user?.tier}>
                      <Avatar
                        src={
                          currentAvatar ||
                          user?.avatarUrl ||
                          "https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=transparent"
                        }
                        alt="Avatar"
                        size="sm"
                        className="cursor-pointer"
                      />
                    </PlanAvatarRing>
                  </Button>
                  <Dropdown.Popover className="w-60 p-1.5 bg-card rounded-2xl shadow-xl border border-border">
                    <div className="px-2.5 py-2 border-b border-border mb-1 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-foreground">
                          {user?.fullName || "Trader"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[130px]">
                          {user?.email}
                        </p>
                      </div>
                      <PlanBadge plan={user?.tier} size="sm" />
                    </div>
                    <Dropdown.Menu className="outline-none space-y-0.5">
                      <Dropdown.Item
                        href="/dashboard/settings"
                        label="Profile Settings"
                      />
                      <Dropdown.Item href="/dashboard/settings?tab=subscription" label="Membership & Plan" />
                      <Dropdown.Item href="/dashboard/support" label="Help & Support" />
                      <Dropdown.Separator />
                      <Dropdown.Item
                        onAction={() => performLogout("/")}
                        label="Log out"
                        className="text-rose-600 data-[focused]:bg-rose-50 dark:data-[focused]:bg-rose-500/10 data-[focused]:text-rose-600 cursor-pointer"
                      />
                    </Dropdown.Menu>
                  </Dropdown.Popover>
                </Dropdown.Root>
              </div>
            </div>
          </header>

          {/* Pending Email Verification Banner (shown when OTP was skipped due to daily quota/SMTP limit) */}
          <EmailVerificationBanner
            email={user?.email}
            initialVerified={user?.emailVerified !== false}
          />

          {/* Daily Loss Limit Warning / Stop-Trading Nudge */}
          <DailyLossAlertBanner userId={user?.id} />

          {/* Scrollable Page Content */}
          <main
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden w-full max-w-full min-w-0 p-4 md:p-8 relative z-10 custom-scrollbar"
            data-lenis-prevent="true"
          >
            <div className="max-w-[1400px] w-full min-w-0 mx-auto">{children}</div>
          </main>

          {/* Mobile Floating Action Button ("+" Log Trade) - Strictly restricted to Dashboard & Trade Logs (Journal) */}
          {(activeRoute === "/dashboard" || activeRoute === "/dashboard/journal") && (
            <FloatingActionButton
              onClick={() => setIsLogTradeModalOpen(true)}
              isSheetOpen={isLogTradeModalOpen || isMobileMenuOpen}
            />
          )}

          {/* Controlled Log Trade Bottom Sheet for Mobile & Header Actions */}
          <LogTradeModal
            customTrigger={<span className="hidden" aria-hidden="true" />}
            isOpen={isLogTradeModalOpen}
            onClose={() => setIsLogTradeModalOpen(false)}
          />

          {/* Daily & Post-Trade Mood Check-In Slider */}
          <MoodCheckinModal userId={user?.id} />
        </div>
      </div>
    </div>
  );
}

function NavItem({
  href,
  icon,
  label,
  active = false,
  onClick,
  isProFeature,
  badge,
  isCollapsed = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
  isProFeature?: boolean;
  badge?: string;
  isCollapsed?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={isCollapsed ? label : undefined} 
      className={`flex items-center rounded-lg text-sm font-medium transition-all duration-300 ease-in-out overflow-hidden ${isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2'} ${
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
      }`}
    >
      <span className={`shrink-0 ${active ? "text-foreground" : "text-muted-foreground"}`}>
        {icon}
      </span>
      <span className={`whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 max-w-0 ml-0 overflow-hidden' : 'opacity-100 max-w-[200px]'}`}>
        {label}
      </span>

      {/* Badges for Pro features or Coming Soon */}
      {!isCollapsed && isProFeature && (
        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 tracking-wider font-mono">
          PRO
        </span>
      )}
      {!isCollapsed && badge && (
        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-foreground text-background tracking-wider">
          {badge}
        </span>
      )}
    </Link>
  );
}
