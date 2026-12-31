import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import RecruitmentForm from "@/components/forms/recruitmentForm";
import { buildMetadata } from "@/lib/seo/metadata";
import { notFound } from "next/navigation";
import { isFlagEnabled } from "@/lib/server/flags";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  path: "/recruitment",
  title: "Recruitment",
  description: "Apply to join Point Blank, the student-run open source community.",
});

export default async function RegisterPage() {
  if (!(await isFlagEnabled("recruitment_open"))) notFound();
  return (
    <div>
      <Toaster position="top-center" />
      <RecruitmentForm />
    </div>
  );
}


