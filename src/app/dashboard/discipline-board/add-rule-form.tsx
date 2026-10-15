"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

export function AddRuleForm() {
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setIsSubmitting(true);
    await fetch("/api/user/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    setText("");
    setIsSubmitting(false);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 max-w-sm mb-6">
      <input
        type="text"
        placeholder="Add a new trading rule..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={isSubmitting}
        className="flex-1 bg-card border border-border rounded-lg px-4 py-2 text-sm outline-none focus:border-primary"
      />
      <button
        type="submit"
        disabled={isSubmitting || !text.trim()}
        className="bg-primary text-primary-foreground p-2 rounded-lg hover:bg-primary/90 disabled:opacity-50"
      >
        <Plus size={18} />
      </button>
    </form>
  );
}
