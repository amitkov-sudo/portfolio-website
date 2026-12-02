"use client";

import * as React from "react";
import { Send } from "lucide-react";

import { SOCIALS } from "@/content/portfolio";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { IntakeForm } from "@/components/sections/intake-form";

type Topic = "project" | "research";

type MessageState = {
  name: string;
  email: string;
  message: string;
};

const EMPTY_MESSAGE: MessageState = { name: "", email: "", message: "" };

const FIELD =
  "h-11 w-full rounded-xl bg-white/5 px-4 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/20";

const TOPICS: { id: Topic; label: string; heading: string }[] = [
  { id: "project", label: "Start a project", heading: "Project request" },
  { id: "research", label: "Research and partnerships", heading: "Message" },
];

const EMAIL_HREF =
  SOCIALS.find((s) => s.label === "Email")?.href ?? "mailto:alex.mitkov.dev@gmail.com";

function ResearchForm() {
  const [state, setState] = React.useState<MessageState>(EMPTY_MESSAGE);
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = React.useState("");

  function onChange<K extends keyof MessageState>(key: K, value: MessageState[K]) {
    setState((s) => ({ ...s, [key]: value }));
    if (status !== "idle") {
      setStatus("idle");
      setErrorMessage("");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: "research", ...state }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus("error");
        setErrorMessage(data?.error || "Failed to send message.");
        return;
      }

      setStatus("success");
      setState(EMPTY_MESSAGE);
    } catch {
      setStatus("error");
      setErrorMessage("Something went wrong. Please try again.");
    }
  }

  return (
    <form className="mt-5 space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="text-xs font-semibold tracking-[0.22em] uppercase text-white/55">Name</span>
          <input
            className={FIELD}
            value={state.name}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder="Full name"
            autoComplete="name"
            required
          />
        </label>
        <label className="space-y-2">
          <span className="text-xs font-semibold tracking-[0.22em] uppercase text-white/55">Email</span>
          <input
            className={FIELD}
            value={state.email}
            onChange={(e) => onChange("email", e.target.value)}
            placeholder="name@company.com"
            autoComplete="email"
            type="email"
            required
          />
        </label>
      </div>
      <label className="space-y-2 block">
        <span className="text-xs font-semibold tracking-[0.22em] uppercase text-white/55">Message</span>
        <textarea
          className="min-h-[140px] w-full resize-y rounded-xl bg-white/5 px-4 py-3 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/20"
          value={state.message}
          onChange={(e) => onChange("message", e.target.value)}
          placeholder="Describe the research, collaboration or role."
          required
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="submit" variant="primary" disabled={status === "loading"}>
          {status === "loading" ? (
            "Sending..."
          ) : (
            <>
              Send <Send className="h-4 w-4" />
            </>
          )}
        </Button>

        {status === "success" ? (
          <p className="text-sm text-emerald-300">Message sent.</p>
        ) : status === "error" ? (
          <p className="text-sm text-red-300">{errorMessage}</p>
        ) : (
          <a className="text-sm text-white/70 hover:text-white underline underline-offset-4" href={EMAIL_HREF}>
            Prefer email?
          </a>
        )}
      </div>
    </form>
  );
}

export function Contact() {
  const [topic, setTopic] = React.useState<Topic>("project");
  const current = TOPICS.find((t) => t.id === topic) ?? TOPICS[0];

  return (
    <section id="contact" className="scroll-mt-24 py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow="Contact" title="Request a quote." />

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] [&>*]:min-w-0">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-white">{current.heading}</h3>
              <div role="radiogroup" aria-label="Topic" className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={topic === t.id}
                    onClick={() => setTopic(t.id)}
                    className={
                      topic === t.id
                        ? "rounded-full bg-white px-4 py-2 text-sm font-medium text-black"
                        : "rounded-full bg-white/5 px-4 py-2 text-sm text-white/75 ring-1 ring-white/10 hover:bg-white/10 hover:text-white transition-colors"
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {topic === "project" ? <IntakeForm /> : <ResearchForm />}
          </Card>

          <Card className="p-6">
            <h3 className="text-sm font-semibold text-white">Links</h3>

            <div className="mt-5 space-y-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-4 py-3 ring-1 ring-white/10 hover:bg-white/[0.06] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 text-white/80">
                      <s.icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-medium text-white">{s.label}</span>
                  </div>
                  <span className="text-xs text-white/45 truncate max-w-[50%]">
                    {s.href.replace("mailto:", "")}
                  </span>
                </a>
              ))}
            </div>
          </Card>
        </div>
      </Container>
    </section>
  );
}
