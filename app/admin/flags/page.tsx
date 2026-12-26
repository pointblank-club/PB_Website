import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import FlagsPanel from "@/components/admin/FlagsPanel";
import verifyAuth from "@/lib/verifyAuth";
import { getFlagStates } from "@/lib/server/flags";
import connectDB from "@/lib/db/connection";

export const metadata = {
  title: "Feature Flags - Point Blank Admin",
};

export default async function AdminFlagsPage() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session");

  if (!sessionCookie || !(await verifyAuth(sessionCookie.value))) {
    redirect("/admin");
  }

  await connectDB();
  const flags = await getFlagStates();

  return <FlagsPanel initialFlags={flags} />;
}
