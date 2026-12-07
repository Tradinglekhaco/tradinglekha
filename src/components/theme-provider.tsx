"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { ThemeProvider as NextThemesProvider } from "next-themes"

// Suppress the React 19 false positive warning caused by next-themes inline script
if (process.env.NODE_ENV === "development") {
  const currentError = console.error as unknown as {
    (...args: unknown[]): void
    __nextThemesPatched?: boolean
  }

  if (!currentError.__nextThemesPatched) {
    const origError = console.error
    const patchedError = (...args: unknown[]) => {
      if (typeof args[0] === "string" && args[0].includes("Encountered a script tag")) {
        return
      }
      origError(...args)
    }
    patchedError.__nextThemesPatched = true
    console.error = patchedError
  }
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  const pathname = usePathname()
  const isLightOnlyRoute =
    pathname === "/" ||
    pathname.startsWith("/about") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/pricing") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms") ||
    pathname.startsWith("/auth/login") ||
    pathname.startsWith("/auth/signup")
  return (
    <NextThemesProvider
      {...props}
      forcedTheme={isLightOnlyRoute ? "light" : props.forcedTheme}
    >
      {children}
    </NextThemesProvider>
  )
}

