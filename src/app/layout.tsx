import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ascend",
  description: "Academic planning and grade analytics",
};

const nav = [
  { href: "/", label: "Dashboard" },
  { href: "/semesters", label: "Semesters" },
  { href: "/calendar", label: "Calendar" },
  { href: "/gpa", label: "GPA" },
  { href: "/transfer", label: "Transfer credits" },
  { href: "/degree", label: "Degree progress" },
  { href: "/scales", label: "Grading scales" },
];

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col md:flex-row">
          <aside className="shrink-0 border-b border-grid bg-surface px-4 py-4 md:min-h-screen md:w-52 md:border-b-0 md:border-r md:py-6">
            <Link href="/" className="block px-2 text-lg font-semibold tracking-tight">
              Ascend
            </Link>
            <p className="px-2 pb-4 pt-0.5 text-xs text-ink-soft">
              Academic planning
            </p>
            <nav aria-label="Main">
              <ul className="flex flex-wrap gap-1 md:flex-col">
                {nav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-md px-2 py-1.5 text-sm text-ink hover:bg-page hover:text-accent"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
          <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
