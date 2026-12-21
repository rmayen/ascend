"use client";

import Link from "next/link";

// Route-level error boundary. Server action and render errors land here
// instead of a bare 500 page.
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card mx-auto mt-16 max-w-md px-6 py-6 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="pt-2 text-sm text-ink-soft">
        The last action could not be completed. Your saved data is unchanged.
      </p>
      <div className="flex justify-center gap-2 pt-4">
        <button type="button" className="btn btn-primary" onClick={() => reset()}>
          Try again
        </button>
        <Link href="/" className="btn btn-secondary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
