import { redirect } from "next/navigation";

type VerifyLoginPageProps = {
  searchParams: Promise<{ method?: string }>;
};

export default async function VerifyLoginPage({
  searchParams,
}: VerifyLoginPageProps) {
  const params = await searchParams;
  const method = params.method === "phone" ? "phone" : "email";
  redirect(`/auth/verify?method=${method}`);
}
