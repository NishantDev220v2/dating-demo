"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_MODE, DUPLE_URL } from "@/lib/demo";

/** Only on pages outside the app (the role picker): app screens are locked to the window height and show the
 * same note in the sidebar instead, so this bar never pushes them off screen. */
export default function DemoBanner() {
  const pathname = usePathname();
  if (!DEMO_MODE || pathname !== "/demo") return null;
  return (
    <div className="w-full bg-[#0E1428] px-4 py-2 text-center text-[13px] text-white">
      <strong className="text-[#FBA92A]">Live demo by Duple.</strong>{" "}
      Everyone here is made up, and your copy is deleted after two hours.{" "}
      <Link href="/demo" className="ml-2 font-semibold underline underline-offset-2 hover:text-[#FBA92A]">
        Switch role
      </Link>
      <a href={`${DUPLE_URL}/contact`} className="ml-3 font-semibold underline underline-offset-2 hover:text-[#FBA92A]">
        Talk to Duple
      </a>
    </div>
  );
}
