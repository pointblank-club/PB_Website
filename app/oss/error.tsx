"use client";

import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OssError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error("[OSS] page error", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-pbpages px-3 py-6 font-medium text-zinc-300 sm:px-4 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-[1700px] items-center justify-center sm:min-h-[calc(100vh-11rem)] sm:px-6 lg:px-10 xl:px-[80px]">
        <div className="flex w-full max-w-lg flex-col items-center rounded-[20px] border border-red-400/10 bg-[#1c1c1c] px-4 py-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.28)] sm:rounded-[28px] sm:px-8 sm:py-10">
          <h2 className="mb-4 text-center text-2xl font-medium text-white">
            Failed to load data
          </h2>
          <p className="mb-8 max-w-md text-center text-sm leading-relaxed text-zinc-500 sm:text-base">
            We couldn&apos;t load the contributions data. Please try again.
          </p>
          <button
            onClick={() =>
              startTransition(() => {
                router.refresh();
                reset();
              })
            }
            className="flex items-center rounded-full bg-[#39FF14] px-6 py-3 text-sm font-medium uppercase tracking-[0.18em] text-black transition-colors hover:bg-[#32e600] sm:text-base sm:tracking-[0.24em]"
          >
            Retry Connection
          </button>
        </div>
      </div>
    </div>
  );
}
