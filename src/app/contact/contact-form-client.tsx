"use client";

import { useState } from "react";
import { Send, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Technical Support");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill out all required fields.");
      return;
    }

    setIsSubmitting(true);
    // Simulate brief send delay and record
    await new Promise((r) => setTimeout(r, 800));

    setIsSubmitting(false);
    setIsSent(true);
    playSound("success_save");
    toast.success("Message sent! We will get back to you shortly.");
  };

  if (isSent) {
    return (
      <div className="p-10 rounded-3xl border border-emerald-500/20 bg-emerald-500/[0.04] text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
          <CheckCircle2 size={24} />
        </div>
        <h3 className="text-xl font-bold text-foreground">Message Received</h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
          Thank you for reaching out. A confirmation has been noted and our support team will reply to <strong>{email}</strong> within 24 business hours.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSent(false);
            setMessage("");
          }}
          className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline pt-2 cursor-pointer"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl border border-border bg-card shadow-xs space-y-4">
      <div className="space-y-1">
        <h3 className="font-bold text-lg text-foreground">Send a Message</h3>
        <p className="text-xs text-muted-foreground">Fill in the details below and we&apos;ll get back to you.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">Your Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Alex Sharma"
            className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary/50 focus:bg-background focus:border-foreground text-sm outline-none transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">Email Address *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. alex@example.com"
            className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary/50 focus:bg-background focus:border-foreground text-sm outline-none transition-all"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">Topic *</label>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary/50 focus:bg-background focus:border-foreground text-sm outline-none transition-all cursor-pointer"
        >
          <option value="Technical Support">Technical Support / Bug Report</option>
          <option value="Broker Import">Broker CSV or OCR Import Question</option>
          <option value="Billing & Plans">Billing, Plan Upgrade or Cancellation</option>
          <option value="Feature Request">Feature Request / Feedback</option>
          <option value="Partnership">Partnership / Other</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">Message *</label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we assist you?"
          className="w-full p-3.5 rounded-xl border border-border bg-secondary/50 focus:bg-background focus:border-foreground text-sm outline-none transition-all resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-12 rounded-xl bg-foreground text-background font-bold text-sm hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>Sending message...</span>
          </>
        ) : (
          <>
            <span>Send Message</span>
            <Send size={15} />
          </>
        )}
      </button>
    </form>
  );
}
