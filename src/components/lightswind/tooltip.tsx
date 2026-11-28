import * as React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import ReactDOM from "react-dom";

// --- Context Types ---
interface TooltipContextType {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  content: React.ReactNode;
  config: TooltipConfig;
  triggerRef: React.MutableRefObject<HTMLElement | null>;
  showTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
  hideTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
  handleMouseEnter: () => void;
  handleMouseLeave: () => void;
}

interface TooltipConfig {
  side: "top" | "right" | "bottom" | "left";
  align: "center" | "start" | "end";
  sideOffset: number;
  variant: "default" | "info" | "success" | "warning" | "error";
  hideArrow: boolean;
  maxWidth: string | number;
}

const TooltipContext = React.createContext<TooltipContextType | undefined>(undefined);

// --- Tooltip Props ---
export interface TooltipProps {
  children: React.ReactNode;
  content?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  hideDelay?: number;
  side?: "top" | "right" | "bottom" | "left";
  align?: "center" | "start" | "end";
  sideOffset?: number;
  variant?: "default" | "info" | "success" | "warning" | "error";
  hideArrow?: boolean;
  maxWidth?: string | number;
  asChild?: boolean;
  disabled?: boolean;
}

// --- Main Tooltip Component ---
const Tooltip: React.FC<TooltipProps> = ({
  children,
  content,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  delayDuration = 100,
  hideDelay = 60,
  side = "top",
  align = "center",
  sideOffset = 6,
  variant = "default",
  hideArrow = false,
  maxWidth = "20rem",
  asChild = false,
  disabled = false,
}) => {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const triggerRef = React.useRef<HTMLElement | null>(null);

  const setOpen = React.useCallback(
    (value: boolean | ((prev: boolean) => boolean)) => {
      if (!isControlled) {
        setUncontrolledOpen(value);
      }
      if (onOpenChange) {
        const newValue = typeof value === "function" ? value(open) : value;
        onOpenChange(newValue);
      }
    },
    [isControlled, onOpenChange, open]
  );

  const showTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = React.useMemo(
    () => ({
      side,
      align,
      sideOffset,
      variant,
      hideArrow,
      maxWidth,
    }),
    [side, align, sideOffset, variant, hideArrow, maxWidth]
  );

  React.useEffect(() => {
    return () => {
      if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, []);

  // Dismiss tooltip when tapping/clicking outside on mobile or desktop
  React.useEffect(() => {
    if (!open) return;
    const handlePointerDownOutside = (e: PointerEvent) => {
      if (triggerRef.current && triggerRef.current.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => document.removeEventListener("pointerdown", handlePointerDownOutside);
  }, [open, setOpen]);

  const handleMouseEnter = React.useCallback(() => {
    if (disabled || !content) return;
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    if (showTimeoutRef.current) {
      clearTimeout(showTimeoutRef.current);
      showTimeoutRef.current = null;
    }
    showTimeoutRef.current = setTimeout(() => setOpen(true), delayDuration);
  }, [disabled, content, setOpen, delayDuration]);

  const handleMouseLeave = React.useCallback(() => {
    if (disabled) return;
    if (showTimeoutRef.current) {
      clearTimeout(showTimeoutRef.current);
      showTimeoutRef.current = null;
    }
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    hideTimeoutRef.current = setTimeout(() => setOpen(false), hideDelay);
  }, [disabled, setOpen, hideDelay]);

  const contextValue = React.useMemo(
    () => ({
      open,
      setOpen,
      content,
      config,
      triggerRef,
      showTimeoutRef,
      hideTimeoutRef,
      handleMouseEnter,
      handleMouseLeave,
    }),
    [open, setOpen, content, config, triggerRef, handleMouseEnter, handleMouseLeave]
  );

  return (
    <TooltipContext.Provider value={contextValue}>
      {disabled ? (
        children
      ) : (
        <TooltipTrigger asChild={asChild} triggerRef={triggerRef}>
          {children}
        </TooltipTrigger>
      )}
      <TooltipContentDisplay />
    </TooltipContext.Provider>
  );
};

// --- TooltipTrigger Component ---
interface TooltipTriggerProps {
  children: React.ReactNode;
  asChild?: boolean;
  triggerRef?: React.MutableRefObject<HTMLElement | null>;
}

const TooltipTrigger = React.forwardRef<HTMLElement, TooltipTriggerProps>(
  ({ children, asChild = false, triggerRef }, ref) => {
    const context = React.useContext(TooltipContext);
    if (!context) {
      throw new Error("TooltipTrigger must be used within a Tooltip");
    }

    const combinedRef = React.useCallback(
      (node: HTMLElement | null) => {
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLElement | null>).current = node;
        }
        if (triggerRef) {
          triggerRef.current = node;
        }
      },
      [ref, triggerRef]
    );

    const handleClick = (e: React.MouseEvent<HTMLElement>) => {
      if (asChild && React.isValidElement(children)) {
        (children.props as any)?.onClick?.(e);
      }
      context.setOpen((prev) => !prev);
    };

    const triggerProps = {
      ref: combinedRef,
      onMouseEnter: context.handleMouseEnter,
      onMouseLeave: context.handleMouseLeave,
      onClick: handleClick,
      onFocus: () => context.setOpen(true),
      onBlur: () => context.setOpen(false),
    };

    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children as React.ReactElement<any>, triggerProps);
    }

    return (
      <div className="inline-flex items-center" {...triggerProps}>
        {children}
      </div>
    );
  }
);
TooltipTrigger.displayName = "TooltipTrigger";

// --- TooltipContentDisplay (Zero Flying Bug, Smooth In-Place Reveal) ---
const TooltipContentDisplay = () => {
  const context = React.useContext(TooltipContext);
  if (!context) return null;

  const { open, content, config, triggerRef } = context;
  const [position, setPosition] = React.useState<{ x: number; y: number } | null>(null);
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const calculatePosition = React.useCallback(() => {
    if (!triggerRef.current) return null;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const contentWidth = contentRef.current ? contentRef.current.offsetWidth : 160;
    const contentHeight = contentRef.current ? contentRef.current.offsetHeight : 34;

    let x = 0;
    let y = 0;
    const { side, align, sideOffset } = config;

    switch (side) {
      case "top":
        y = triggerRect.top - contentHeight - sideOffset;
        break;
      case "bottom":
        y = triggerRect.bottom + sideOffset;
        break;
      case "left":
        x = triggerRect.left - contentWidth - sideOffset;
        break;
      case "right":
        x = triggerRect.right + sideOffset;
        break;
    }

    if (side === "top" || side === "bottom") {
      switch (align) {
        case "start":
          x = triggerRect.left;
          break;
        case "end":
          x = triggerRect.right - contentWidth;
          break;
        default:
          x = triggerRect.left + triggerRect.width / 2 - contentWidth / 2;
          break;
      }
    } else {
      switch (align) {
        case "start":
          y = triggerRect.top;
          break;
        case "end":
          y = triggerRect.bottom - contentHeight;
          break;
        default:
          y = triggerRect.top + triggerRect.height / 2 - contentHeight / 2;
          break;
      }
    }

    // Viewport bounds clamping
    const padding = 10;
    if (x < padding) x = padding;
    if (x + contentWidth > window.innerWidth - padding) {
      x = window.innerWidth - contentWidth - padding;
    }
    if (y < padding) y = padding;
    if (y + contentHeight > window.innerHeight - padding) {
      y = window.innerHeight - contentHeight - padding;
    }

    return { x: Math.round(x), y: Math.round(y) };
  }, [config, triggerRef]);

  // Synchronously compute position as soon as `open` becomes true
  React.useLayoutEffect(() => {
    if (open) {
      const pos = calculatePosition();
      if (pos) setPosition(pos);
    } else {
      setPosition(null);
    }
  }, [open, calculatePosition]);

  // Live scroll / resize re-anchoring
  React.useEffect(() => {
    if (open) {
      const handleUpdate = () => {
        const pos = calculatePosition();
        if (pos) setPosition(pos);
      };
      window.addEventListener("resize", handleUpdate, { passive: true });
      window.addEventListener("scroll", handleUpdate, { passive: true, capture: true });
      return () => {
        window.removeEventListener("resize", handleUpdate);
        window.removeEventListener("scroll", handleUpdate, { capture: true });
      };
    }
  }, [open, calculatePosition]);

  const getVariantClasses = React.useCallback(() => {
    const { variant } = config;
    switch (variant) {
      case "info":
        return "bg-blue-600 text-white border-blue-500/30 shadow-blue-500/10";
      case "success":
        return "bg-emerald-600 text-white border-emerald-500/30 shadow-emerald-500/10";
      case "warning":
        return "bg-amber-500 text-black border-amber-400/40 shadow-amber-500/10";
      case "error":
        return "bg-rose-600 text-white border-rose-500/30 shadow-rose-500/10";
      default:
        return "bg-zinc-950/95 dark:bg-zinc-900/95 text-zinc-100 border-zinc-800/80 dark:border-zinc-700/70 shadow-2xl shadow-black/40";
    }
  }, [config]);

  if (!mounted || !content) return null;

  return ReactDOM.createPortal(
    <AnimatePresence>
      {open && position && (
        <motion.div
          ref={contentRef}
          onMouseEnter={context.handleMouseEnter}
          onMouseLeave={context.handleMouseLeave}
          style={{
            position: "fixed",
            top: position.y,
            left: position.x,
            maxWidth: config.maxWidth,
            zIndex: 99999,
          }}
          initial={{
            opacity: 0,
            scale: 0.96,
            y: config.side === "top" ? 3 : config.side === "bottom" ? -3 : 0,
            x: config.side === "left" ? 3 : config.side === "right" ? -3 : 0,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
            x: 0,
            transition: {
              duration: 0.14,
              ease: [0.16, 1, 0.3, 1], // Apple/Vercel smooth crisp cubic bezier
            },
          }}
          exit={{
            opacity: 0,
            scale: 0.97,
            transition: {
              duration: 0.08,
              ease: "easeOut",
            },
          }}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-[11px] font-medium leading-relaxed tracking-normal border pointer-events-none select-none backdrop-blur-md",
            getVariantClasses()
          )}
        >
          {!config.hideArrow && (
            <div
              className={cn(
                "absolute w-1.5 h-1.5 rotate-45 pointer-events-none",
                config.variant === "default" ? "bg-zinc-950 dark:bg-zinc-900 border-zinc-800/80 dark:border-zinc-700/70" : "bg-current opacity-30",
                config.side === "top" && "bottom-[-3px] border-b border-r",
                config.side === "bottom" && "top-[-3px] border-t border-l",
                config.side === "left" && "right-[-3px] border-t border-r",
                config.side === "right" && "left-[-3px] border-b border-l"
              )}
              style={{
                left: config.side === "top" || config.side === "bottom" ? "calc(50% - 3px)" : undefined,
                top: config.side === "left" || config.side === "right" ? "calc(50% - 3px)" : undefined,
              }}
            />
          )}
          {content}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const HeadingTooltip: React.FC<{
  children: React.ReactNode;
  tip: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
  showIndicator?: boolean;
}> = ({ children, tip, side = "bottom", className, showIndicator = true }) => {
  return (
    <Tooltip content={tip} side={side} maxWidth="18rem">
      <span
        className={cn(
          "inline-flex items-center gap-1 cursor-help select-none",
          showIndicator && "decoration-dotted underline-offset-4 hover:underline",
          className
        )}
      >
        {children}
      </span>
    </Tooltip>
  );
};

export { Tooltip, TooltipTrigger };
export const Tooltips = Tooltip;

export const TooltipContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  (props, _ref) => {
    return <div {...props} />;
  }
);
TooltipContent.displayName = "TooltipContent";

export const TooltipProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};
