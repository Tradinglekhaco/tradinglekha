import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { PublicNavAuth } from "@/components/public-nav-auth";
import { ShapeWaves } from "@/components/shape-waves";
import { FinalCta } from "@/components/final-cta";
import { AnimatedNavLinks } from "@/components/animated-nav";
import { Mail, Clock, MessageSquare, ShieldCheck } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import type { Metadata } from "next";
import { ContactFormClient } from "./contact-form-client";

export const metadata: Metadata = {
  title: "Contact Support | Tradinglekha",
  description: "Get in touch with the Tradinglekha support team for technical assistance, billing inquiries, or feedback.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <PublicNavbar />

      <main className="pt-32 pb-16 flex flex-col items-center flex-1">
        <section className="w-full max-w-[1100px] mx-auto px-6 py-12 md:py-16">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-foreground mb-4">
              We&apos;re here to <span className="text-emerald-500">help.</span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg font-medium leading-relaxed">
              Have a question about broker CSV imports, billing, or discipline rules? Reach out to our dedicated support team.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: Contact Information */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <Mail size={20} />
                  </span>
                  <div>
                    <h3 className="font-bold text-sm text-foreground">Direct Email</h3>
                    <p className="text-xs text-muted-foreground">General support &amp; inquiries</p>
                  </div>
                </div>
                <a 
                  href="mailto:support@tradinglekha.com" 
                  className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline block pt-1"
                >
                  support@tradinglekha.com
                </a>
              </div>

              <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <h3 className="font-bold text-sm text-foreground">Privacy &amp; Compliance</h3>
                    <p className="text-xs text-muted-foreground">Data requests &amp; account deletion</p>
                  </div>
                </div>
                <a 
                  href="mailto:privacy@tradinglekha.com" 
                  className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline block pt-1"
                >
                  privacy@tradinglekha.com
                </a>
              </div>

              <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-3">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    <Clock size={20} />
                  </span>
                  <div>
                    <h3 className="font-bold text-sm text-foreground">Turnaround Time</h3>
                    <p className="text-xs text-muted-foreground">Monday through Saturday</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                  We strive to respond to all inquiries within <strong>24 business hours</strong>. Priority tickets from Pro &amp; Premium accounts are escalated first.
                </p>
              </div>
            </div>

            {/* Right 7 Cols: Interactive Contact Form */}
            <div className="lg:col-span-7">
              <ContactFormClient />
            </div>
          </div>
        </section>

        <FinalCta />
      </main>

      <ShapeWaves />
    </div>
  );
}
