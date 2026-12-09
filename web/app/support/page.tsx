"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  ChevronDown,
  Clock3,
  Mail,
  MessageCircle,
  Send,
  Check,
} from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { LEGAL_HELP_PATH, LEGAL_PRIVACY_PATH } from "@/lib/legal/routes";
import { toastError, toastSuccess } from "@/lib/toast";

type SupportTab = "contact" | "faqs";

const SUBJECT_OPTIONS = [
  "Account Issues",
  "Matching & Discovery",
  "Events",
  "Messages & Chat",
  "Technical Support",
  "Privacy & Data Requests",
  "Billing & Premium",
  "Feedback & Suggestions",
  "Account Delete Request",
  "Other",
] as const;

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I create an Duple Match account?",
    a: "Open Duple Match and choose Sign up with email, phone, Google, or Apple. Verify your contact, complete your profile steps, and you're ready to discover matches.",
  },
  {
    q: "How does matching work?",
    a: "When you and someone else both like each other (from Discover or an Event), you unlock a chat. You can message anytime from the Messages tab.",
  },
  {
    q: "How do Events work?",
    a: "Browse Events, mark yourself as Interested or Going, then view other attendees on the event Matches page. Liking someone there works the same as Discover — mutual likes create a chat.",
  },
  {
    q: "How do I manage privacy or delete my account?",
    a: `Review our Privacy Policy for data practices. You can delete your account from Settings, or email hello@duple-match.example.com with the subject "Delete My Account."`,
  },
  {
    q: "I'm having trouble with chat or the app.",
    a: "Try a hard refresh, confirm you're online, and make sure you're signed in on the same account. If it continues, send us a message under Technical Support with device and browser details.",
  },
];

const SUPPORT_EMAIL = "hello@duple-match.example.com";

export default function SupportPage() {
  const [tab, setTab] = useState<SupportTab>("contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [otherSubject, setOtherSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    html.classList.add("support-page");
    body.classList.add("support-page");
    html.classList.remove("app-viewport-locked", "legal-page");
    body.classList.remove("app-viewport-locked", "legal-page");
    html.style.overflow = "visible";
    html.style.overflowX = "hidden";
    html.style.overflowY = "auto";
    html.style.height = "auto";
    body.style.overflow = "visible";
    body.style.height = "auto";

    return () => {
      html.classList.remove("support-page");
      body.classList.remove("support-page");
    };
  }, []);

  const errors = useMemo(
    () => ({
      name: name.trim().length < 2 ? "Please enter your full name." : "",
      email: !/^\S+@\S+\.\S+$/.test(email.trim())
        ? "Please enter a valid email address."
        : "",
      topic: !topic ? "Please select a topic." : "",
      otherSubject:
        topic === "Other" && otherSubject.trim().length < 2
          ? "Please tell us what you need help with."
          : "",
      message:
        message.trim().length < 10
          ? "Please include at least 10 characters."
          : "",
    }),
    [name, email, topic, otherSubject, message],
  );
  const canSubmit = Object.values(errors).every((error) => !error);

  const showError = (field: keyof typeof errors) =>
    touched[field] ? errors[field] : "";

  const markTouched = (field: string) =>
    setTouched((current) => ({ ...current, [field]: true }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({
      name: true,
      email: true,
      topic: true,
      otherSubject: true,
      message: true,
    });
    if (!canSubmit || sending) {
      toastError("Please check the highlighted fields.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/v1/support-queries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          subject: topic === "Other" ? otherSubject.trim() : undefined,
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSubmitted(true);
        toastSuccess("Your message has been sent.");
      } else {
        toastError(json.message ?? "Something went wrong. Please try again.");
      }
    } catch {
      toastError("Network error. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-page-bg text-text-primary">

      {/* Navbar */}
      <nav className="bg-page-bg px-4 pb-3 pt-4 md:px-8 md:pb-4 md:pt-5">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between rounded-2xl border border-outline bg-surface px-4 py-2.5 shadow-sm md:px-5">
          <Link href="/" className="inline-flex shrink-0 items-center group transition-opacity hover:opacity-85">
            <AppLogo variant="lockup" baseSize={30} />
          </Link>
          <div className="hidden items-center gap-7 text-[15px] font-semibold leading-[1.4] text-text-secondary md:flex">
            <Link href="/auth" className="transition-colors hover:text-primary-rose">Discover</Link>
            <Link href="/events" className="transition-colors hover:text-primary-rose">Events</Link>
            <Link href="/premium" className="transition-colors hover:text-primary-rose">Premium</Link>
            <button
              type="button"
              onClick={() => setTab("faqs")}
              className="transition-colors hover:text-primary-rose"
            >
              FAQ
            </button>
          </div>
          <Link
            href="/login"
            className="rounded-full bg-brand-gradient px-4 py-2 text-sm font-semibold leading-none text-[#FFFDF9] shadow-sm shadow-primary-rose/20 transition hover:brightness-[1.03] md:px-5"
          >
            Sign in
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="border-b border-outline bg-surface-alt/40 px-4 pb-10 pt-12 text-center md:pb-14 md:pt-16">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-primary-rose/20 bg-primary-rose/10 px-3.5 py-1">
          <MessageCircle size={13} className="text-primary-rose" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-rose">
            Support Center
          </span>
        </div>
        <h1 className="font-display text-[32px] font-semibold leading-[1.1] tracking-tight text-text-primary md:text-[42px] lg:text-[48px]">
          How Can We Help You?
        </h1>
        <p className="mx-auto mt-4 max-w-[600px] text-[15px] font-normal leading-[1.6] text-text-secondary md:text-base">
          Get support, find answers, or reach out to our team. We&apos;re here
          to help you find meaningful connections on Duple Match.
        </p>
      </section>

      {/* Tabs */}
      <div className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[52px] max-w-[1200px] justify-center gap-8 px-4" role="tablist" aria-label="Support options">
          {(
            [
              { id: "contact" as const, label: "Contact Us" },
              { id: "faqs" as const, label: "FAQs" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                role="tab"
                aria-selected={active}
                aria-controls={`${item.id}-panel`}
                id={`${item.id}-tab`}
                className={`relative py-4 text-[14px] font-semibold leading-[1.4] transition-colors md:text-[15px] ${
                  active
                    ? "text-primary-rose"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-brand-gradient" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main content */}
      <main className="mx-auto max-w-[1200px] px-6 pb-10 pt-7 md:px-8 md:pb-16 md:pt-12">
        {tab === "contact" ? submitted ? (
          <div id="contact-panel" role="tabpanel" aria-labelledby="contact-tab" className="mx-auto max-w-[880px] rounded-2xl border border-outline bg-surface px-6 py-12 text-center shadow-sm md:px-10 md:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2D7A4F]/12 text-[#2D7A4F] dark:text-[#6BCB95]">
              <Check size={28} strokeWidth={2.5} />
            </div>
            <h2 className="mt-6 font-display text-[23px] font-semibold leading-[1.2] tracking-tight text-text-primary md:text-[28px]">
              Message sent successfully
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[14px] font-normal leading-[1.5] text-text-secondary md:text-[15px]">
              Thanks for reaching out. Our team will get back to you within 24 hours.
            </p>
            <Link
              href="/"
              className="mt-7 inline-flex h-12 items-center rounded-full bg-brand-gradient px-6 text-[14px] font-semibold leading-none text-[#FFFDF9] shadow-md shadow-primary-rose/20 transition hover:brightness-[1.03] focus:outline-none focus:ring-4 focus:ring-primary-rose/20"
            >
              Return home
            </Link>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            noValidate
            id="contact-panel"
            role="tabpanel"
            aria-labelledby="contact-tab"
            className="mx-auto max-w-[880px] rounded-2xl border border-outline bg-surface p-5 shadow-sm md:p-10"
          >
            <div className="mb-7 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-rose/10">
                <Send size={16} className="text-primary-rose" />
              </div>
              <div>
                <h2 className="font-display text-[23px] font-semibold leading-[1.2] tracking-tight text-text-primary md:text-[28px]">
                  Send Us a Message
                </h2>
                <p className="mt-2 text-[14px] font-normal leading-[1.5] text-text-secondary md:text-[15px]">
                  Fill out the form below and we&apos;ll get back to you within 24 hours.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <Field label="Full name" required error={showError("name")}>
                <input
                  id="support-name"
                  name="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => markTouched("name")}
                  placeholder="Enter your full name"
                  className="support-input"
                  autoComplete="name"
                />
              </Field>

              <Field label="Email address" required error={showError("email")}>
                <input
                  id="support-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => markTouched("email")}
                  placeholder="your.email@example.com"
                  className="support-input"
                  autoComplete="email"
                />
              </Field>

              <Field label="Topic" required error={showError("topic")}>
                <div className="relative">
                  <select
                    id="support-topic"
                    name="topic"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    onBlur={() => markTouched("topic")}
                    className="support-input appearance-none pr-10"
                  >
                    <option value="">Select a topic</option>
                    {SUBJECT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                </div>
              </Field>

              {topic === "Other" ? (
                <Field label="Subject" required error={showError("otherSubject")}>
                  <input
                    id="support-subject"
                    name="subject"
                    required
                    value={otherSubject}
                    onChange={(e) => setOtherSubject(e.target.value)}
                    onBlur={() => markTouched("otherSubject")}
                    placeholder="What can we help with?"
                    className="support-input"
                  />
                </Field>
              ) : null}

              <Field label="Message" required error={showError("message")}>
                <textarea
                  id="support-message"
                  name="message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onBlur={() => markTouched("message")}
                  placeholder="Describe your issue or question in detail..."
                  rows={6}
                  className="support-input min-h-[140px] resize-y py-[14px]"
                />
              </Field>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-gradient text-[14px] font-semibold leading-none tracking-wide text-[#FFFDF9] shadow-md shadow-primary-rose/20 transition hover:brightness-[1.03] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={15} />
              {sending ? "Sending…" : "Send Message"}
            </button>
          </form>
        ) : (
          <section id="faqs-panel" role="tabpanel" aria-labelledby="faqs-tab" className="mx-auto max-w-[880px] rounded-2xl border border-outline bg-surface p-5 shadow-sm md:p-10">
            <h2 className="font-display text-[23px] font-semibold leading-[1.2] tracking-tight text-text-primary md:text-[28px]">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-[14px] font-normal leading-[1.5] text-text-secondary md:text-[15px]">
              Find quick answers to common questions about Duple Match.
            </p>
            <div className="mt-7 divide-y divide-border">
            {FAQS.map((item, index) => {
              const open = openFaq === index;
              return (
                <div
                  key={item.q}
                  className="py-5 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : index)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 text-left"
                  >
                    <span className="text-[15px] font-bold leading-[1.4] text-text-primary md:text-base">
                      <span className="mr-3 text-primary-rose">{String(index + 1).padStart(2, "0")}</span>
                      {item.q}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-primary-rose transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                  {open && (
                    <p className="mt-3 max-w-2xl pl-9 text-[14px] font-normal leading-[1.7] text-text-secondary">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
            </div>
          </section>
        )}

        {/* Get in Touch */}
        <section className="mx-auto mt-10 max-w-[920px] md:mt-14">
          <h2 className="text-center font-display text-[23px] font-semibold leading-[1.2] tracking-tight text-text-primary md:text-[28px]">
            Get in Touch
          </h2>
          <div className="mt-5 grid items-stretch gap-4 sm:grid-cols-3 md:mt-6 md:gap-6">
            <TouchItem
              icon={<Mail size={16} className="text-primary-rose" />}
              title="Email Support"
              lines={[SUPPORT_EMAIL, "Response within 24 hours"]}
            />
            <TouchItem
              icon={<Clock3 size={16} className="text-primary-rose" />}
              title="Business Hours"
              lines={["Monday – Friday", "9:00 AM – 6:00 PM IST"]}
            />
            <TouchItem
              icon={<Building2 size={16} className="text-primary-rose" />}
              title="Office Address"
              lines={["County, louth", "Ireland"]}
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-outline bg-surface-alt/40">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-8 px-5 py-9 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-8 md:px-6 md:py-10">
          <div className="col-span-2 md:col-span-1">
            <AppLogo variant="lockup" baseSize={30} />
            <p className="mt-3 max-w-xs text-[14px] font-normal leading-[1.5] text-text-secondary">
              A thoughtful dating experience designed for
              real connections.
            </p>
          </div>
          <FooterCol
            title="Explore"
            links={[
              { href: "/auth", label: "Get started" },
              { href: "/support", label: "Support" },
              { href: LEGAL_HELP_PATH, label: "Terms" },
            ]}
          />
          <FooterCol
            title="Product"
            links={[
              { href: "/auth", label: "Discover" },
              { href: "/auth", label: "Events" },
              { href: "/auth", label: "Messages" },
              { href: "/auth", label: "Premium" },
            ]}
          />
          <FooterCol
            title="Legal"
            className="col-span-2 md:col-span-1"
            links={[
              { href: LEGAL_PRIVACY_PATH, label: "Privacy Policy" },
              { href: LEGAL_HELP_PATH, label: "Terms & Conditions" },
              { href: "/support", label: "Contact Us" },
              { href: "/login", label: "Sign in" },
            ]}
          />
        </div>
        <div className="border-t border-outline/70">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-5 text-[12px] font-normal leading-[1.4] text-text-muted md:flex-row md:items-center md:justify-between md:px-6">
            <p>&copy; {new Date().getFullYear()} Duple Match. All rights reserved.</p>
            <div className="flex flex-wrap gap-4 font-medium">
              <Link href="/support" className="transition-colors hover:text-primary-rose">Support</Link>
              <Link href={LEGAL_PRIVACY_PATH} className="transition-colors hover:text-primary-rose">Privacy Policy</Link>
              <Link href={LEGAL_HELP_PATH} className="transition-colors hover:text-primary-rose">Terms</Link>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-semibold leading-[1.4] text-text-primary">
        {label}
        {required ? <span className="ml-0.5 text-primary-rose">*</span> : null}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-2 block text-[12px] font-medium leading-[1.4] text-[#9A3412] dark:text-[#F07167]">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function TouchItem({
  icon,
  title,
  lines,
}: {
  icon: React.ReactNode;
  title: string;
  lines: string[];
}) {
  return (
    <div className="flex min-h-[122px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-4 text-center shadow-sm md:min-h-[132px]">
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-rose/10">
        {icon}
      </div>
      <p className="text-[14px] font-bold leading-[1.4] text-text-primary">{title}</p>
      {lines.map((line) => (
        <p key={line} className="mt-0.5 text-[13px] font-normal leading-[1.5] text-text-secondary">
          {line}
        </p>
      ))}
    </div>
  );
}

function FooterCol({
  title,
  links,
  className = "",
}: {
  title: string;
  links: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-text-muted">
        {title}
      </p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link, index) => (
          <li key={`${title}-${index}-${link.label}`}>
            <Link
              href={link.href}
              className="text-[13px] font-normal leading-[1.5] text-text-secondary transition hover:text-primary-rose"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

