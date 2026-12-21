import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-16 max-w-md px-6 py-6 text-center">
      <h1 className="text-lg font-semibold">Not found</h1>
      <p className="pt-2 text-sm text-ink-soft">
        That page or record does not exist. It may have been deleted.
      </p>
      <div className="flex justify-center pt-4">
        <Link href="/" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
