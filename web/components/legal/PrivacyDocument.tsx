import Link from "next/link";
import { Mail } from "lucide-react";
import { APP_HOME_PATH } from "@/lib/legal/routes";
import {
  PRIVACY_EMAIL,
  PRIVACY_SECTIONS,
  type PolicyBlock,
} from "@/lib/legal/privacy-sections";

function PolicyBlockView({ block }: { block: PolicyBlock }) {
  if (block.type === "text") {
    return (
      <p className="mt-3 text-sm leading-relaxed text-text-secondary md:text-[15px]">
        {block.content}
      </p>
    );
  }

  if (block.type === "bullets") {
    return (
      <ul className="mt-3 space-y-2.5">
        {block.items.map((item) => (
          <li
            key={item}
            className="flex gap-3 text-sm leading-relaxed text-text-secondary md:text-[15px]"
          >
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-rose" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.type === "highlight") {
    return (
      <div className="mt-4 rounded-2xl border border-outline/70 bg-surface-alt/65 p-4 md:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-rose">
          {block.title}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary md:text-[15px]">
          {block.text}
        </p>
      </div>
    );
  }

  return (
    <p className="mt-3 text-sm leading-relaxed text-text-secondary md:text-[15px]">
      {block.prefix}{" "}
      <a
        href={`mailto:${PRIVACY_EMAIL}`}
        className="inline-flex items-center gap-1 font-bold text-primary-rose hover:underline"
      >
        {PRIVACY_EMAIL}
        <Mail className="h-3.5 w-3.5" aria-hidden />
      </a>
      {block.suffix ?? ""}
    </p>
  );
}

type PrivacyDocumentProps = {
  className?: string;
};

export default function PrivacyDocument({ className = "" }: PrivacyDocumentProps) {
  return (
    <article className={className}>
      <section className="border-b border-outline/50 pb-7 md:pb-8">
        <p className="text-sm leading-relaxed text-text-secondary md:text-[15px]">
          Welcome to Duple Match (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or
          &ldquo;our&rdquo;). This Privacy Policy describes how we collect, use,
          and protect your personal data when you use our services, including
          the Duple Match mobile apps (available on Android and iOS in the Dating
          category) and our website{" "}
          <Link
            href={APP_HOME_PATH}
            className="font-semibold text-primary-rose hover:underline"
          >
            Duple Match
          </Link>
          .
        </p>
        <p className="mt-3 text-sm leading-relaxed text-text-secondary md:text-[15px]">
          By using Duple Match, you agree to this policy and consent to the
          practices described herein.
        </p>
      </section>

      {PRIVACY_SECTIONS.map((section, index) => (
        <section
          key={section.title}
          className="border-b border-outline/50 py-7 last:border-b-0 md:py-8"
        >
          <h2 className="font-display text-lg font-semibold tracking-tight text-text-primary md:text-xl">
            {index + 1}. {section.title}
          </h2>
          {section.blocks.map((block, blockIndex) => (
            <PolicyBlockView
              key={`${section.title}-${blockIndex}`}
              block={block}
            />
          ))}
        </section>
      ))}
    </article>
  );
}
