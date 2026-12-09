import LegalPageScrollLayout from "@/components/legal/LegalPageScrollLayout";

export default function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LegalPageScrollLayout>{children}</LegalPageScrollLayout>;
}
