import { redirect } from "next/navigation";

export default function LoginPhoneOtpPage() {
  redirect("/auth/verify?method=phone");
}
