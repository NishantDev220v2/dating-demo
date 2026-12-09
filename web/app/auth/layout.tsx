import AuthOAuthProvider from "@/components/auth/AuthOAuthProvider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthOAuthProvider>{children}</AuthOAuthProvider>;
}
