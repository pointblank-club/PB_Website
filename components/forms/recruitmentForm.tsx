"use client";
import { useEffect, useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { years, branches } from "@/lib/constants/dropdownOptions";
import Success from "./success";
import toast from "react-hot-toast";
import CustomSelect from "@/components/ui/custom-select";
import PageHeader from "@/components/ui/PageHeader";
import ReviewInformationForm from "./recruitmentForm/ReviewInformationForm";
import posthog from "posthog-js";

interface FormData {
  name: string;
  email: string;
  whatsapp_number: string;
  college_id: string;
  year_of_study: string;
  branch: string;
  about: string;
}

const RecruitmentForm: React.FC = () => {
  const [isSuccess, setSuccess] = useState<boolean>(false);
  const [mode, setMode] = useState<boolean>(false);
  const [display, setDisplay] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [currentStep, setCurrentStep] = useState<"form" | "review">("form");
  const [formDataForSubmission, setFormDataForSubmission] =
    useState<FormData | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    clearErrors,
  } = useForm<FormData>({
    defaultValues: {
      name: "",
      email: "",
      whatsapp_number: "",
      college_id: "",
      year_of_study: "",
      branch: "",
      about: "",
    },
  });

  const watchedYear = watch("year_of_study");

  // Scroll to top when step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  // Update mode when year changes
  useEffect(() => {
    if (watchedYear === "1st year") {
      setMode(true);
    } else {
      setMode(false);
    }
    setDisplay(true);
  }, [watchedYear]);

  const submitRegistration = async (data: FormData): Promise<boolean> => {
    try {
      const response = await fetch(
        "/api/registration/recruitment?action=addRegistration",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        },
      );

      const result = await response.json();

      if (!response.ok || result.error) {
        toast.error(result.error || "Registration failed");
        return false;
      }

      toast.success("Registration successful!");
      return true;
    } catch {
      toast.error("Registration failed");
      return false;
    }
  };

  const onSubmit: SubmitHandler<FormData> = async (data: FormData) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    if (currentStep === "form") {
      // Check for duplicates before proceeding
      try {
        const response = await fetch(
          "/api/registration/recruitment?action=checkDuplicates",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: data.email,
              whatsapp_number: data.whatsapp_number,
              college_id: data.college_id,
            }),
          },
        );

        const result = await response.json();

        if (response.status === 409) {
          // Duplicate found
          const fields = result.duplicates || [];
          const labels: string[] = [];
          if (fields.includes("email")) labels.push("Email");
          if (fields.includes("phone")) labels.push("Phone number");
          if (fields.includes("college_id")) labels.push("College ID");
          toast.error(`${labels.join(", ")} already registered`);
          setIsSubmitting(false);
          return;
        }

        if (!response.ok) {
          // Server error (e.g. 500) — not a duplicate issue
          toast.error(
            result.error || "Failed to verify details. Please try again.",
          );
          setIsSubmitting(false);
          return;
        }
      } catch {
        toast.error("Failed to verify details. Please try again.");
        setIsSubmitting(false);
        return;
      }

      setFormDataForSubmission(data);
      setCurrentStep("review");
      posthog.capture("recruitment_form_review_opened", {
        year_of_study: data.year_of_study,
        branch: data.branch,
      });
      setIsSubmitting(false);
      return;
    }

    if (currentStep === "review") {
      try {
        // Submit registration directly
        const success = await submitRegistration(data);
        if (success) {
          posthog.capture("recruitment_submitted", {
            year_of_study: data.year_of_study,
            branch: data.branch,
          });
          setSuccess(true);
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
  };

  if (isSuccess) {
    return (
      <div>
        <Success
          message="Registration Successful! Good Luck for the Test!"
          joinLink="https://chat.whatsapp.com/GBk0QHwhtUi35fFAZZGVRI?s=sw&p=a&mlu=4"
        />
      </div>
    );
  }

  const handleEditInformation = () => {
    setCurrentStep("form");
    if (formDataForSubmission) {
      Object.entries(formDataForSubmission).forEach(([key, value]) => {
        setValue(key as keyof FormData, value);
      });
    }
  };

  const handleSubmitRegistration = async (data: FormData) => {
    await onSubmit(data);
  };

  if (currentStep === "review" && formDataForSubmission) {
    return (
      <ReviewInformationForm
        formDataForSubmission={formDataForSubmission}
        isSubmitting={isSubmitting}
        onEditInformation={handleEditInformation}
        onSubmitRegistration={handleSubmitRegistration}
      />
    );
  }

  return (
    <>
      <PageHeader title="Recruitment Form" />
      <div className="wrap pt-10 pb-24 md:pt-14">
        <div className="max-w-[720px]">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-6">
              <p className="text-sm text-fg-muted">
                <span className="text-danger"> * </span>Fields are required
              </p>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-fg-body">
                  Full Name<span className="text-danger"> * </span>
                </label>
                <input
                  {...register("name", {
                    required: "Name is required",
                    validate: (value) =>
                      value.trim().length >= 2 ||
                      "Name must be at least 2 characters",
                    maxLength: {
                      value: 100,
                      message: "Name must be less than 100 characters",
                    },
                  })}
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  className="field"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-danger">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-2">
                  <label
                    id="branch-label"
                    className="block text-sm font-medium text-fg-body"
                  >
                    Branch<span className="text-danger"> * </span>
                  </label>
                  <CustomSelect
                    {...register("branch", {
                      required: "Branch is required",
                    })}
                    options={branches.map((branch) => ({
                      value: branch,
                      label: branch,
                    }))}
                    value={watch("branch") || ""}
                    onChange={(value) => {
                      setValue("branch", value);
                      clearErrors("branch");
                    }}
                    placeholder="Select Branch"
                    labelledBy="branch-label"
                    error={errors.branch?.message}
                  />
                </div>

                <div className="space-y-2">
                  <label
                    id="year-label"
                    className="block text-sm font-medium text-fg-body"
                  >
                    Year of Study<span className="text-danger"> * </span>
                  </label>
                  <CustomSelect
                    {...register("year_of_study", {
                      required: "Year of study is required",
                    })}
                    options={years.map((year) => ({
                      value: year,
                      label: year,
                    }))}
                    value={watch("year_of_study") || ""}
                    onChange={(value) => {
                      setValue("year_of_study", value);
                      clearErrors("year_of_study");
                    }}
                    placeholder="Select Year"
                    labelledBy="year-label"
                    error={errors.year_of_study?.message}
                  />
                </div>
              </div>

              {display && (
                <div className="space-y-2">
                  {mode ? (
                    <>
                      <label className="block text-sm font-medium text-fg-body">
                        Admission Number (For 1st Years)
                        <span className="text-danger"> * </span>
                      </label>
                      <input
                        {...register("college_id", {
                          required: "Admission Number is required",
                          pattern: {
                            value: /^[1-9][0-9][A-Z]{4}[0-9]{4}$/,
                            message: "Invalid format. Expected: 19ABCD1234",
                          },
                        })}
                        name="college_id"
                        type="text"
                        placeholder="Enter admission number (e.g., 19ABCD1234)"
                        className="field"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-sm font-medium text-fg-body">
                        USN
                        <span className="text-danger"> * </span>
                      </label>
                      <input
                        {...register("college_id", {
                          required: "USN is required",
                          pattern: {
                            value: /^[1][D][S][1-3][0-9][A-Z]{2}[0-9]{3}$/,
                            message: "Invalid format. Expected: 1DS21CS123",
                          },
                        })}
                        name="college_id"
                        type="text"
                        placeholder="Enter your USN (e.g., 1DS21CS123)"
                        className="field"
                      />
                    </>
                  )}
                  {errors.college_id && (
                    <p className="mt-1 text-sm text-danger">
                      {errors.college_id.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-medium text-fg-body">
                  <div className="flex items-center gap-2">
                    <span>
                      Email<span className="text-danger"> * </span>
                    </span>
                  </div>
                </label>
                <input
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Invalid email format",
                    },
                  })}
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  className="field"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-danger">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-fg-body">
                  WhatsApp Number
                  <span className="text-danger"> * </span>
                </label>
                <input
                  {...register("whatsapp_number", {
                    required: "WhatsApp Number is required",
                    pattern: {
                      value: /^[6-9]\d{9}$/,
                      message:
                        "Invalid phone number (10 digits starting with 6-9)",
                    },
                  })}
                  maxLength={10}
                  name="whatsapp_number"
                  placeholder="Enter your WhatsApp number"
                  className="field"
                />
                {errors.whatsapp_number && (
                  <p className="mt-1 text-sm text-danger">
                    {errors.whatsapp_number.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-fg-body">
                  Tell us something about yourself (max 150 words)
                  <span className="text-danger"> * </span>
                </label>
                <textarea
                  {...register("about", {
                    required: "This field is required",
                    minLength: {
                      value: 10,
                      message: "Please write at least 10 characters",
                    },
                    validate: (value) => {
                      const wordCount = value
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean).length;
                      if (wordCount > 150)
                        return `Maximum 150 words allowed (you have ${wordCount})`;
                      return true;
                    },
                  })}
                  name="about"
                  rows={6}
                  maxLength={1500}
                  placeholder="I am a..."
                  className="field resize-none"
                />
                {errors.about && (
                  <p className="mt-1 text-sm text-danger">
                    {errors.about.message}
                  </p>
                )}
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn w-full py-3 btn-solid"
                >
                  {isSubmitting ? "Processing..." : "Review Information"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default RecruitmentForm;
