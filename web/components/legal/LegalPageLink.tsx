import type { AnchorHTMLAttributes, ReactNode } from "react";
import { LEGAL_NEW_TAB_REL } from "@/lib/legal/routes";

type LegalPageLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
};

/** Opens Duple Match legal pages in a new tab — never inside the app shell. */
export default function LegalPageLink({
  href,
  children,
  ...props
}: LegalPageLinkProps) {
  return (
    <a href={href} target="_blank" rel={LEGAL_NEW_TAB_REL} {...props}>
      {children}
    </a>
  );
}
