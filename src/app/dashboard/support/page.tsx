'use client';
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

export default function SupportPage() {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const submitTicket = async () => {
    if (!subject || !description) return alert("Please fill fields");
    
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, description })
    });
    
    if (res.ok) {
      alert("Ticket submitted!");
      setSubject("");
      setDescription("");
    } else {
      alert("Failed to submit ticket");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Support Center</h1>
        <p className="text-muted-foreground text-sm mt-1">Submit tickets and get help.</p>
      </div>

      <div className="max-w-xl space-y-4">
        <div className="p-4 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg text-sm">
          <strong>Sensitive Data Warning:</strong> Please do not include passwords, OTPs, or API secrets in your screenshots or descriptions.
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Subject</label>
          <Input value={subject} onChange={setSubject} placeholder="E.g. Issue with AI Extraction" />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea 
            className="w-full flex min-h-[120px] rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue..."></textarea>
        </div>

        <Button onClick={submitTicket} className="bg-primary text-primary-foreground">Submit Ticket</Button>
      </div>
    </div>
  );
}
