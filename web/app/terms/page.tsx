import { redirect } from "next/navigation";
import { LEGAL_HELP_PATH } from "@/lib/legal/routes";

export default function TermsPage() {
  redirect(LEGAL_HELP_PATH);
}
