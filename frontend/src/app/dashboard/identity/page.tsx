import { redirect } from "next/navigation";
import { createClient } from "@/backend/db/server";
import IdentityContent from "./IdentityContent";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ScanRadar — DID Identity",
  description: "Your decentralized identity (DID) on ScanRadar — view, verify, and share your cryptographic identity.",
};

export default async function IdentityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <IdentityContent user={user} />;
}
