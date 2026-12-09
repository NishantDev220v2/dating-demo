import LegalPageScrollLayout from "@/components/legal/LegalPageScrollLayout";

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LegalPageScrollLayout>{children}</LegalPageScrollLayout>;
}
