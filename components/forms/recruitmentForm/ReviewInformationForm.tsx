"use client";
import PageHeader from "@/components/ui/PageHeader";

interface FormData {
  name: string;
  email: string;
  whatsapp_number: string;
  college_id: string;
  year_of_study: string;
  branch: string;
  about: string;
}

interface ReviewInformationFormProps {
  formDataForSubmission: FormData;
  isSubmitting: boolean;
  onEditInformation: () => void;
  onSubmitRegistration: (data: FormData) => void;
}

const ReviewInformationForm: React.FC<ReviewInformationFormProps> = ({
  formDataForSubmission,
  isSubmitting,
  onEditInformation,
  onSubmitRegistration,
}) => {
  const details = [
    { label: "Name", value: formDataForSubmission.name },
    { label: "Email", value: formDataForSubmission.email },
    { label: "Branch", value: formDataForSubmission.branch },
    { label: "Year", value: formDataForSubmission.year_of_study },
    {
      label:
        formDataForSubmission.year_of_study === "1st year"
          ? "Admission Number"
          : "USN",
      value: formDataForSubmission.college_id,
    },
    { label: "WhatsApp", value: formDataForSubmission.whatsapp_number },
  ];

  return (
    <>
      <PageHeader title="Review Your Information" />
      <div className="wrap pt-10 pb-24 md:pt-14">
        <div className="max-w-[720px]">
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {details.map(({ label, value }) => (
              <div key={label} className="border-t border-rule py-4">
                <dt className="text-sm text-fg-muted">{label}</dt>
                <dd className="mt-0.5 truncate font-medium">{value}</dd>
              </div>
            ))}
            <div className="border-y border-rule py-4 sm:col-span-2">
              <dt className="text-sm text-fg-muted">About Yourself</dt>
              <dd className="mt-0.5 leading-relaxed">
                {formDataForSubmission.about}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex gap-3">
            <button
              onClick={onEditInformation}
              className="btn flex-1 btn-line py-3"
            >
              Edit Information
            </button>
            <button
              onClick={() => onSubmitRegistration(formDataForSubmission)}
              disabled={isSubmitting}
              className="btn flex-1 py-3 btn-solid"
            >
              {isSubmitting ? "Proceeding..." : "Verify & Submit"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ReviewInformationForm;
