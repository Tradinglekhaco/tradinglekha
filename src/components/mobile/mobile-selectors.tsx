"use client";

import React, { ReactNode, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, Check } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "react-aria-components";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { playSound } from "@/lib/sound";

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string;
  badgeColor?: string;
  isSelected?: boolean;
  onSelect: () => void;
  isDestructive?: boolean;
}

export interface MobileDropdownProps {
  trigger?: ReactNode;
  label?: string;
  icon?: ReactNode;
  iconOnly?: boolean;
  hasActiveFilter?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
  headerBadge?: ReactNode;
  items: DropdownMenuItem[];
  align?: "start" | "end" | "center";
  className?: string;
  popoverWidth?: string;
}

/**
 * Premium Dropdown matching the desktop Profile Icon dropdown style:
 * Rounded-2xl, border-border, shadow-xl, p-1.5, with smooth checkmarks & sound.
 */
export function MobileDropdown({
  trigger,
  label,
  icon,
  iconOnly = false,
  hasActiveFilter = false,
  headerTitle,
  headerSubtitle,
  headerBadge,
  items,
  popoverWidth = "w-64",
}: MobileDropdownProps) {
  return (
    <Dropdown.Root>
      {trigger ? (
        <Button className="outline-none cursor-pointer border-none bg-transparent p-0 focus:outline-none">
          {trigger}
        </Button>
      ) : (
        <Button
          onClick={() => playSound("click")}
          aria-label={label || headerTitle || "Filter"}
          className={`relative inline-flex items-center justify-center rounded-xl bg-secondary/80 hover:bg-secondary text-xs font-semibold text-foreground border border-border transition-all cursor-pointer shadow-xs active:scale-95 outline-none shrink-0 ${
            iconOnly ? "w-8 h-8 p-0" : "gap-1.5 px-3 py-1.5"
          }`}
        >
          {icon}
          {!iconOnly && label && <span>{label}</span>}
          {!iconOnly && <ChevronDown size={14} className="text-muted-foreground ml-0.5" />}
          {iconOnly && hasActiveFilter && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary ring-2 ring-card" />
          )}
        </Button>
      )}

      <Dropdown.Popover className={`${popoverWidth} p-1.5 bg-card rounded-2xl shadow-xl border border-border z-50`}>
        {(headerTitle || headerSubtitle || headerBadge) && (
          <div className="px-3 py-2 border-b border-border mb-1">
            <div className="flex items-center justify-between gap-2">
              {headerTitle && (
                <p className="text-xs font-bold text-foreground truncate">{headerTitle}</p>
              )}
              {headerBadge}
            </div>
            {headerSubtitle && (
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{headerSubtitle}</p>
            )}
          </div>
        )}

        <Dropdown.Menu className="outline-none space-y-0.5">
          {items.map((item) => (
            <Dropdown.Item
              key={item.id}
              unstyled
              onAction={() => {
                playSound("click");
                item.onSelect();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer select-none ${
                item.isSelected
                  ? "bg-secondary text-foreground font-bold"
                  : item.isDestructive
                  ? "text-rose-500 hover:bg-rose-500/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {item.icon && <span className="shrink-0">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.badge && (
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                      item.badgeColor || "bg-secondary text-foreground border-border"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {item.isSelected && (
                  <Check size={14} className="text-primary stroke-[2.5]" />
                )}
              </div>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.Root>
  );
}

export interface ArrowStepperItem {
  id: string;
  label: string;
  sublabel?: string;
  dotColor?: string;
  badge?: string;
}

export interface MobileArrowStepperProps {
  items: ArrowStepperItem[];
  currentId: string;
  onChange: (id: string) => void;
  label?: string;
  className?: string;
  enableDropdown?: boolean;
  dropdownHeader?: string;
}

/**
 * Space-Saving Arrow Stepper with sleek Prev/Next controls and optional Dropdown popup.
 * Solves the problem of multi-row pill clusters taking up half the mobile screen.
 */
export function MobileArrowStepper({
  items,
  currentId,
  onChange,
  label,
  className = "",
  enableDropdown = true,
  dropdownHeader,
}: MobileArrowStepperProps) {
  const currentIndex = items.findIndex((item) => item.id === currentId);
  const activeItem = items[currentIndex] || items[0];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSound("click");
    const prevIndex = (currentIndex - 1 + items.length) % items.length;
    onChange(items[prevIndex].id);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSound("click");
    const nextIndex = (currentIndex + 1) % items.length;
    onChange(items[nextIndex].id);
  };

  const dropdownItems: DropdownMenuItem[] = items.map((it) => ({
    id: it.id,
    label: it.label,
    badge: it.badge,
    isSelected: it.id === currentId,
    onSelect: () => onChange(it.id),
    icon: it.dotColor ? (
      <span className={`w-2 h-2 rounded-full shrink-0 ${it.dotColor}`} />
    ) : undefined,
  }));

  const centerContent = (
    <div className="flex items-center justify-center gap-1.5 px-2 py-1 min-w-0 max-w-[180px] truncate">
      {activeItem?.dotColor && (
        <span className={`w-2 h-2 rounded-full shrink-0 ${activeItem.dotColor}`} />
      )}
      <span className="text-xs font-bold text-foreground truncate">
        {activeItem?.label}
      </span>
      {activeItem?.badge && (
        <span className="text-[10px] font-mono text-muted-foreground shrink-0">
          ({activeItem.badge})
        </span>
      )}
      {enableDropdown && (
        <ChevronDown size={13} className="text-muted-foreground shrink-0" />
      )}
    </div>
  );

  return (
    <div
      className={`inline-flex items-center bg-secondary/80 rounded-xl border border-border p-0.5 shadow-2xs h-9 ${className}`}
    >
      {/* Optional Leading Tag */}
      {label && (
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider pl-2.5 pr-1 select-none shrink-0">
          {label}:
        </span>
      )}

      {/* Prev Arrow */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Previous option"
        className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer active:scale-90 shrink-0"
      >
        <ChevronLeft size={15} />
      </button>

      {/* Center Label (or Dropdown Trigger) */}
      {enableDropdown ? (
        <MobileDropdown
          headerTitle={dropdownHeader || label || "Select Option"}
          items={dropdownItems}
          trigger={centerContent}
          popoverWidth="w-64"
        />
      ) : (
        centerContent
      )}

      {/* Next Arrow */}
      <button
        type="button"
        onClick={handleNext}
        aria-label="Next option"
        className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer active:scale-90 shrink-0"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

export interface CarouselItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string;
}

export interface MobileCarouselProps {
  items: CarouselItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutId?: string;
  showArrows?: boolean;
  className?: string;
  trackClassName?: string;
  itemClassName?: string;
  pillClassName?: string;
}

/**
 * Mobile Carousel Tabs with optional arrow controls and smooth magnetic sliding pill.
 * Free of bloat, strictly responsive, and enables effortless horizontal swiping on mobile.
 */
export function MobileCarousel({
  items,
  activeId,
  onChange,
  layoutId = "mobile-carousel-pill",
  showArrows = false,
  className = "",
  trackClassName = "",
  itemClassName = "",
  pillClassName = "",
}: MobileCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const currentIndex = items.findIndex((it) => it.id === activeId);

  // Auto-scroll active item into visible view smoothly
  useEffect(() => {
    const el = itemRefs.current[activeId];
    if (el && trackRef.current) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeId]);

  const handlePrev = () => {
    if (currentIndex > 0) {
      playSound("toggle");
      const prevId = items[currentIndex - 1].id;
      onChange(prevId);
    }
  };

  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      playSound("toggle");
      const nextId = items[currentIndex + 1].id;
      onChange(nextId);
    }
  };

  return (
    <div className={`flex items-center gap-1.5 min-w-0 ${className}`}>
      {showArrows && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          disabled={currentIndex <= 0}
          aria-label="Previous tab"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/80 transition-all cursor-pointer active:scale-90 disabled:opacity-30 disabled:pointer-events-none shrink-0 touch-manipulation"
        >
          <ChevronLeft size={16} />
        </button>
      )}

      <div
        ref={trackRef}
        className={`flex-1 flex items-center gap-1.5 p-1 bg-secondary/80 rounded-xl border border-border overflow-x-auto no-scrollbar touch-pan-x scroll-smooth min-w-0 ${trackClassName}`}
      >
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => {
                playSound("toggle");
                onChange(item.id);
              }}
              className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer select-none shrink-0 ${
                isActive
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              } ${itemClassName}`}
            >
              {isActive && (
                <motion.div
                  layoutId={layoutId}
                  className={`absolute inset-0 bg-card rounded-lg shadow-xs border border-border/70 ${pillClassName}`}
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {item.icon}
                <span>{item.label}</span>
                {item.badge && (
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-muted text-muted-foreground font-normal">
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {showArrows && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          disabled={currentIndex >= items.length - 1}
          aria-label="Next tab"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/80 transition-all cursor-pointer active:scale-90 disabled:opacity-30 disabled:pointer-events-none shrink-0 touch-manipulation"
        >
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
