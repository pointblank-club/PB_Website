import type { Metadata } from "next";
// import RecruitmentForm from "@/components/forms/recruitmentForm";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  path: "/recruitment",
  title: "Recruitment",
  description: "Apply to join Point Blank, the student-run open source community.",
});

export default function RegisterPage() {
  return (
    <div>
      {/* <RecruitmentForm /> */}
    </div>
  );
}


