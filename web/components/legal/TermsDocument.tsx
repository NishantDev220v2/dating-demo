import Link from "next/link";
import { Mail } from "lucide-react";
import {
  TERMS_SECTIONS,
  TERMS_CONTACT_EMAIL,
  type TermsBlock,
} from "@/lib/legal/terms-sections";
import { LEGAL_PRIVACY_PATH } from "@/lib/legal/routes";

function TermsBlockView({ block }: { block: TermsBlock }) {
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

  if (block.type === "privacy-link") {
    return (
      <p className="mt-3 text-sm leading-relaxed text-text-secondary md:text-[15px]">
        Your use of Duple Match is also governed by our{" "}
        <Link
          href={LEGAL_PRIVACY_PATH}
          className="font-bold text-primary-rose hover:underline"
        >
          Privacy Policy
        </Link>
        , which explains how we collect, use, and protect your data.
      </p>
    );
  }

  return (
    <p className="mt-3 text-sm leading-relaxed text-text-secondary md:text-[15px]">
      If you have questions or need support, contact us at{" "}
      <a
        href={`mailto:${TERMS_CONTACT_EMAIL}`}
        className="inline-flex items-center gap-1 font-bold text-primary-rose hover:underline"
      >
        {TERMS_CONTACT_EMAIL}
        <Mail className="h-3.5 w-3.5" aria-hidden />
      </a>
      .
    </p>
  );
}

type TermsDocumentProps = {
  numberedSections?: boolean;
  className?: string;
};

export default function TermsDocument({
  numberedSections = false,
  className = "",
}: TermsDocumentProps) {
  return (
    <article className={className}>
      {TERMS_SECTIONS.map((section, index) => (
        <section
          key={section.title}
          className="border-b border-outline/50 py-7 last:border-b-0 md:py-8"
        >
          <h2 className="font-display text-lg font-semibold tracking-tight text-text-primary md:text-xl">
            {numberedSections ? `${index + 1}. ${section.title}` : section.title}
          </h2>
          {section.blocks.map((block, blockIndex) => (
            <TermsBlockView
              key={`${section.title}-${blockIndex}`}
              block={block}
            />
          ))}
        </section>
      ))}
    </article>
  );
}
