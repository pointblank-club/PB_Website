import Link from "next/link";

export default function RecruitmentBanner() {
  return (
    <div className="mb-10 flex flex-col gap-5 bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div>
        <h3 className="title-item">Registrations are open for recruitment!</h3>
        <p className="mt-1 text-[15px] text-mist">
          Join Point Blank developer community &amp; start building with us.
        </p>
      </div>
      <Link href="/recruitment" className="btn btn-green shrink-0">
        Apply Now
      </Link>
    </div>
  );
}
