"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check, Send } from "lucide-react";

import { SITE, SOCIALS } from "@/content/portfolio";
import { BUDGETS, BUSINESS_TYPES, FEATURES, PAGE_COUNTS, TIMELINES } from "@/content/intake";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type Intake = {
  businessName: string;
  businessType: string;
  businessOther: string;
  website: string;
  features: string[];
  pages: string;
  message: string;
  timeline: string;
  budget: string;
  name: string;
  email: string;
  phone: string;
};

const EMPTY: Intake = {
  businessName: "",
  businessType: "",
  businessOther: "",
  website: "",
  features: [],
  pages: "",
  message: "",
  timeline: "",
  budget: "",
  name: "",
  email: "",
  phone: "",
};

const STEPS = [
  { label: "Business", title: "Your business" },
  { label: "Project", title: "Your project" },
  { label: "Budget", title: "Timeline and budget" },
  { label: "Contact", title: "Your details" },
] as const;
const LAST = STEPS.length - 1;

/* A visitor who leaves halfway finds their answers again on the next visit. */
const DRAFT_KEY = "intake-draft-v1";

const FIELD =
  "h-11 w-full rounded-xl bg-white/5 px-4 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/20";
const LABEL = "text-xs font-semibold tracking-[0.22em] uppercase text-white/55";

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/* Returns the first problem on a step, or "" when the step is complete. */
function problem(step: number, d: Intake): string {
  if (step === 0) {
    if (!d.businessType) return "Pick the type of business.";
    if (d.businessType === "Other" && !d.businessOther.trim()) return "Describe the type of business.";
  }
  if (step === 1 && d.features.length === 0) return "Pick at least one thing the site needs.";
  if (step === 2) {
    if (!d.timeline) return "Pick a timeline.";
    if (!d.budget) return "Pick a budget range.";
  }
  if (step === 3) {
    if (!d.name.trim()) return "Enter your name.";
    if (!isEmail(d.email)) return "Enter a valid email address.";
  }
  return "";
}

function Chip({
  selected,
  multi,
  onClick,
  children,
}: {
  selected: boolean;
  multi?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
        selected
          ? "bg-white font-medium text-black"
          : "bg-white/5 text-white/75 ring-1 ring-white/10 hover:bg-white/10 hover:text-white",
      )}
    >
      {multi && selected ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function Choices({
  label,
  hint,
  options,
  value,
  onPick,
}: {
  label: string;
  hint?: string;
  options: readonly string[];
  value: string | string[];
  onPick: (v: string) => void;
}) {
  const id = React.useId();
  const multi = Array.isArray(value);
  return (
    <div className="space-y-2">
      <p id={id} className={LABEL}>
        {label}
        {hint ? <span className="ml-2 normal-case tracking-normal text-white/40">{hint}</span> : null}
      </p>
      <div role={multi ? "group" : "radiogroup"} aria-labelledby={id} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip
            key={o}
            multi={multi}
            selected={multi ? value.includes(o) : value === o}
            onClick={() => onPick(o)}
          >
            {o}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Field({
  label,
  optional,
  children,
}: {
  label: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className={LABEL}>
        {label}
        {optional ? <span className="ml-2 normal-case tracking-normal text-white/40">Optional</span> : null}
      </span>
      {children}
    </label>
  );
}

function readDraft(): { d: Intake; step: number } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return null;
    const d = { ...EMPTY, ...saved.d };
    if (!Array.isArray(d.features)) d.features = [];
    const step = Math.min(Math.max(0, Number(saved.step) | 0), LAST);
    return { d, step };
  } catch {
    return null;
  }
}

export function IntakeForm() {
  const [d, setD] = React.useState<Intake>(EMPTY);
  const [step, setStep] = React.useState(0);
  const [error, setError] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success">("idle");
  const [trap, setTrap] = React.useState("");
  const [restored, setRestored] = React.useState(false);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const moved = React.useRef(false);

  // Read the saved draft once, after hydration, so the server HTML and the
  // first client render match.
  React.useEffect(() => {
    const draft = readDraft();
    const id = requestAnimationFrame(() => {
      if (draft) {
        setD(draft.d);
        setStep(draft.step);
      }
      setRestored(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  React.useEffect(() => {
    if (!restored || status === "success") return;
    const blank = step === 0 && JSON.stringify(d) === JSON.stringify(EMPTY);
    try {
      if (blank) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ d, step }));
    } catch {
      /* private mode or full storage: the form still works without a draft */
    }
  }, [d, step, status, restored]);

  // Move focus to the new step's heading so keyboard and screen reader users
  // land at the top of the step. Skip the first render.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [step, status]);

  function set<K extends keyof Intake>(key: K, value: Intake[K]) {
    setD((s) => ({ ...s, [key]: value }));
    setError("");
  }

  function toggle(feature: string) {
    set(
      "features",
      d.features.includes(feature) ? d.features.filter((f) => f !== feature) : [...d.features, feature],
    );
  }

  function go(to: number) {
    moved.current = true;
    setError("");
    setStep(to);
  }

  function reset() {
    moved.current = true;
    setD(EMPTY);
    setStep(0);
    setError("");
    setStatus("idle");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const issue = problem(step, d);
    if (issue) {
      setError(issue);
      return;
    }
    if (step < LAST) {
      go(step + 1);
      return;
    }

    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: "project", ...d, hp: trap }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus("idle");
        setError(data?.error || "Your request didn't send. Try again.");
        return;
      }
      moved.current = true;
      setStatus("success");
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* nothing saved to clear */
      }
    } catch {
      setStatus("idle");
      setError("Your request didn't send. Check your connection and try again.");
    }
  }

  const emailHref =
    SOCIALS.find((s) => s.label === "Email")?.href ?? "mailto:alex.mitkov.dev@gmail.com";

  if (status === "success") {
    return (
      <div className="mt-5 space-y-4" role="status">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
          <Check className="h-5 w-5" aria-hidden="true" />
        </span>
        <h4 ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-white outline-none">
          Request sent.
        </h4>
        <p className="text-sm leading-7 text-white/70">
          Alex Mitkov will email <span className="text-white">{d.email}</span> to set up a discovery
          call. The call covers goals, pages and features before any quote.
        </p>
        <Button type="button" variant="secondary" onClick={reset}>
          Send another request
        </Button>
      </div>
    );
  }

  const summary: [string, string, number][] = [
    [
      "Business",
      [d.businessName.trim(), d.businessType === "Other" ? d.businessOther.trim() : d.businessType]
        .filter(Boolean)
        .join(", "),
      0,
    ],
    ["Needs", d.features.join(", "), 1],
    ["Pages", d.pages, 1],
    ["Timeline", d.timeline, 2],
    ["Budget", d.budget, 2],
  ];

  return (
    <form className="mt-5 space-y-6" onSubmit={onSubmit} noValidate>
      <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s.label} className="min-w-0">
            <button
              type="button"
              onClick={() => go(i)}
              disabled={i >= step}
              aria-current={i === step ? "step" : undefined}
              className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1 w-full rounded-full transition-colors",
                  i <= step ? "bg-gradient-to-r from-indigo-400 to-emerald-400" : "bg-white/10",
                )}
              />
              <span
                className={cn(
                  "truncate text-xs",
                  i === step ? "font-medium text-white" : i < step ? "text-white/60 group-hover:text-white" : "text-white/35",
                )}
              >
                <span className="sr-only">Step </span>
                {i + 1}. {s.label}
                {i < step ? <span className="sr-only">, done. Go back to this step.</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <h4 ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-white outline-none">
        {STEPS[step].title}
        <span className="ml-2 text-sm font-normal text-white/45">
          Step {step + 1} of {STEPS.length}
        </span>
      </h4>

      {step === 0 ? (
        <div className="space-y-5">
          <Field label="Business name" optional>
            <input
              className={FIELD}
              value={d.businessName}
              onChange={(e) => set("businessName", e.target.value)}
              placeholder="Bloom Salon"
              autoComplete="organization"
              maxLength={200}
            />
          </Field>
          <Choices
            label="Type of business"
            options={BUSINESS_TYPES}
            value={d.businessType}
            onPick={(v) => set("businessType", v)}
          />
          {d.businessType === "Other" ? (
            <Field label="Describe the business">
              <input
                className={FIELD}
                value={d.businessOther}
                onChange={(e) => set("businessOther", e.target.value)}
                placeholder="Tattoo studio, law office, bakery..."
                maxLength={200}
                autoFocus
              />
            </Field>
          ) : null}
          <Field label="Current website" optional>
            <input
              className={FIELD}
              value={d.website}
              onChange={(e) => set("website", e.target.value)}
              placeholder="yourbusiness.com"
              inputMode="url"
              autoComplete="url"
              maxLength={300}
            />
          </Field>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-5">
          <Choices
            label="The site needs"
            hint="Pick all that apply"
            options={FEATURES}
            value={d.features}
            onPick={toggle}
          />
          <Choices
            label="About how many pages"
            options={PAGE_COUNTS}
            value={d.pages}
            onPick={(v) => set("pages", d.pages === v ? "" : v)}
          />
          <Field label="Anything else" optional>
            <textarea
              className="min-h-[110px] w-full resize-y rounded-xl bg-white/5 px-4 py-3 text-sm text-white ring-1 ring-white/10 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-white/20"
              value={d.message}
              onChange={(e) => set("message", e.target.value)}
              placeholder="Goals, sites you like, or tools you use now."
              maxLength={5000}
            />
          </Field>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <div className="rounded-xl bg-white/[0.03] p-4 ring-1 ring-white/10">
            <p className={LABEL}>Typical project</p>
            <p className="mt-1 text-xl font-semibold text-white tabular-nums">{SITE.priceRange}</p>
            <p className="mt-1 text-sm leading-6 text-white/65">{SITE.hours}</p>
          </div>
          <Choices
            label="Timeline"
            options={TIMELINES}
            value={d.timeline}
            onPick={(v) => set("timeline", v)}
          />
          <Choices label="Budget" options={BUDGETS} value={d.budget} onPick={(v) => set("budget", v)} />
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input
                className={FIELD}
                value={d.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Full name"
                autoComplete="name"
                maxLength={200}
                required
              />
            </Field>
            <Field label="Email">
              <input
                className={FIELD}
                value={d.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                type="email"
                maxLength={200}
                required
              />
            </Field>
          </div>
          <Field label="Phone" optional>
            <input
              className={FIELD}
              value={d.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="(702) 555-0134"
              autoComplete="tel"
              type="tel"
              maxLength={40}
            />
          </Field>

          <dl className="divide-y divide-white/10 rounded-xl bg-white/[0.03] px-4 ring-1 ring-white/10">
            {summary
              .filter(([, value]) => value)
              .map(([label, value, at]) => (
                <div key={label} className="flex items-start gap-3 py-3 text-sm">
                  <dt className="w-20 shrink-0 text-white/50">{label}</dt>
                  <dd className="min-w-0 flex-1 text-white/85">{value}</dd>
                  <button
                    type="button"
                    onClick={() => go(at)}
                    className="shrink-0 text-xs text-white/55 underline underline-offset-4 hover:text-white"
                    aria-label={`Edit ${label.toLowerCase()}`}
                  >
                    Edit
                  </button>
                </div>
              ))}
          </dl>
          <p className="text-xs text-white/55">{SITE.serviceArea}</p>

          {/* Bots fill every field. People never see this one. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Company site
              <input
                tabIndex={-1}
                autoComplete="off"
                name="company_site"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
            </label>
          </div>
        </div>
      ) : null}

      <p role="alert" aria-live="assertive" className="min-h-5 text-sm text-red-300">
        {error}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => go(step - 1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          ) : null}
          <Button type="submit" variant="primary" disabled={status === "loading"}>
            {step < LAST ? (
              <>
                Next <ArrowRight className="h-4 w-4" />
              </>
            ) : status === "loading" ? (
              "Sending..."
            ) : (
              <>
                Send request <Send className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
        <a className="text-sm text-white/70 underline underline-offset-4 hover:text-white" href={emailHref}>
          Prefer email?
        </a>
      </div>
    </form>
  );
}
