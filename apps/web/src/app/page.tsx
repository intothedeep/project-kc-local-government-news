// Purpose: home page — front-and-center entry into the briefing per 2021 review §8.
// Refines the existing CTA stub with a clear description and secondary nav links.
import Link from 'next/link'
import { ArrowRight, MapPin, Mail } from 'lucide-react'

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      {/* Hero */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
          <MapPin size={14} aria-hidden="true" />
          <span>Kansas City metro — Missouri &amp; Kansas</span>
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-5xl">
          KC Local Government News
        </h1>
        <p className="text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
          AI-summarized public meetings from KC-metro jurisdictions. Priority-scored,
          transparently ranked, and every summary links to its source document.
        </p>
      </div>

      {/* Primary CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href="/briefing"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          View today&apos;s briefing
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/about"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 px-6 py-3 text-base font-medium text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          About this project
        </Link>
      </div>

      {/* Feature highlights */}
      <dl className="grid gap-4 sm:grid-cols-3">
        {[
          {
            term: 'Source-linked',
            detail: 'Every AI summary cites its original government document.',
          },
          {
            term: 'Priority-scored',
            detail: 'Five transparent factors rate impact, budget, risk, and timing.',
          },
          {
            term: 'MO + KS coverage',
            detail: 'Pilots span Missouri Sunshine Law and Kansas Open Records Act jurisdictions.',
          },
        ].map(({ term, detail }) => (
          <div
            key={term}
            className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
          >
            <dt className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{term}</dt>
            <dd className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{detail}</dd>
          </div>
        ))}
      </dl>

      {/* Contact */}
      <p className="flex items-center gap-1.5 text-sm text-neutral-400 dark:text-neutral-500">
        <Mail size={12} aria-hidden="true" />
        <a
          href="mailto:news@kclocalgov.news"
          className="hover:text-neutral-600 hover:underline dark:hover:text-neutral-400"
        >
          news@kclocalgov.news
        </a>
      </p>
    </main>
  )
}
