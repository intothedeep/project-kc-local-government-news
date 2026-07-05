// Purpose: root layout — site header nav + base styles.
// Header provides consistent navigation so per-page "back" buttons supplement,
// not replace, the nav (2021 review: back buttons required on jurisdiction pages).
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'KC Local Gov News',
  description:
    'AI-summarized local government meetings for the Kansas City metro — every summary links to its source.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100">
        <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/90 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/90">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
            <Link
              href="/"
              className="text-sm font-bold text-neutral-900 hover:text-blue-600 dark:text-neutral-100 dark:hover:text-blue-400"
            >
              KC Local Gov
            </Link>
            <nav aria-label="Site navigation">
              <ul className="flex items-center gap-5">
                {[
                  { href: '/briefing', label: 'Briefing' },
                  { href: '/alerts', label: '🚨 Alerts' },
                  { href: '/topics', label: 'Topic Map' },
                  { href: '/about', label: 'About' },
                ].map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
