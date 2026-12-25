import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import RecruitmentForm from "@/components/forms/recruitmentForm";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  path: "/recruitment",
  title: "Recruitment",
  description: "Apply to join Point Blank, the student-run open source community.",
});

export default function RegisterPage() {
  return (
    <div>
      <Toaster position="top-center" />
      <RecruitmentForm />
    </div>
  );
}


