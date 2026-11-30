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
    <div className="wrap py-24">
      <h1 className="title-page">Failed to load data</h1>
      <p className="mt-4 max-w-[56ch] text-fg-body">
        We couldn&apos;t load the contributions data. Please try again.
      </p>
      <button
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
        className="btn btn-solid mt-8"
      >
        Retry Connection
      </button>
    </div>
  );
}
