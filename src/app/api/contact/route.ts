import { NextResponse } from "next/server";
import { Resend } from "resend";

import { BUDGETS, BUSINESS_TYPES, FEATURES, PAGE_COUNTS, TIMELINES } from "@/content/intake";

type Body = Record<string, unknown>;

function text(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/* Keeps an answer only when it matches one of the form's own options. */
function pick(v: unknown, options: readonly string[]): string {
  const s = text(v);
  return options.includes(s) ? s : "";
}

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: Request) {
  let body: Body;
  try {
    const parsed = await req.json();
    body = parsed && typeof parsed === "object" ? (parsed as Body) : {};
  } catch {
    return fail("Invalid JSON body.");
  }

  // The intake form has a hidden field that only bots fill in. Answer as if
  // the message went through, so the bot moves on.
  if (text(body.hp)) {
    return NextResponse.json({ ok: true });
  }

  const research = body.topic === "research";
  const topic = research ? "Research and partnerships" : "New project";
  const name = text(body.name);
  const email = text(body.email);
  const phone = text(body.phone, 40);
  const message = text(body.message, 5000);

  if (!name || !email) {
    return fail("Enter your name and email.");
  }
  if (!isValidEmail(email)) {
    return fail("Please enter a valid email.");
  }

  let details: string;
  let subject: string;

  if (research) {
    if (!message) {
      return fail("Enter a message.");
    }
    subject = `[${topic}] Portfolio message from ${name}`;
    details = message;
  } else {
    const type = pick(body.businessType, BUSINESS_TYPES);
    const kind = type === "Other" ? text(body.businessOther) || "Other" : type;
    const features = Array.isArray(body.features)
      ? [...new Set(body.features.map((f) => pick(f, FEATURES)).filter(Boolean))]
      : [];
    const timeline = pick(body.timeline, TIMELINES);
    const budget = pick(body.budget, BUDGETS);

    if (!type || features.length === 0 || !timeline || !budget) {
      return fail("Some answers are missing. Go back and finish each step.");
    }

    const businessName = text(body.businessName);
    const lines = [
      `Business: ${[businessName, kind].filter(Boolean).join(" (")}${businessName ? ")" : ""}`,
      text(body.website, 300) && `Website: ${text(body.website, 300)}`,
      `Needs: ${features.join(", ")}`,
      pick(body.pages, PAGE_COUNTS) && `Pages: ${pick(body.pages, PAGE_COUNTS)}`,
      `Timeline: ${timeline}`,
      `Budget: ${budget}`,
    ].filter(Boolean);

    subject = `[${topic}] ${kind} request from ${name}`;
    details = lines.join("\n") + (message ? `\n\nNotes:\n${message}` : "");
  }

  const resendKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  const from = process.env.CONTACT_FROM;

  if (!resendKey || !to || !from) {
    return fail("Email service is not configured.", 500);
  }

  const resend = new Resend(resendKey);
  const contact = [`Name: ${name}`, `Email: ${email}`, phone && `Phone: ${phone}`]
    .filter(Boolean)
    .join("\n");

  try {
    await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject,
      text: `Topic: ${topic}\n${contact}\n\n${details}\n`,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return fail("Failed to send message.", 500);
  }
}
