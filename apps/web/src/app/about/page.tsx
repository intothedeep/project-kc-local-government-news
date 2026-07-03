// Purpose: about page — what this project is, who's behind it, which
// jurisdictions are covered, and a contact link (2021 review: link to KCDD /
// Code for KC / Beacon; list covered jurisdictions; provide a contact/mailto).
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Mail } from 'lucide-react'
import { getJurisdictions } from '@/apis/getBriefing'

export const metadata = {
  title: 'About — KC Local Gov News',
  description:
    'An AI-assisted local-government news service for the Kansas City metro.',
}

const PARTNERS = [
  { name: 'KC Digital Drive', href: 'https://www.kcdigitaldrive.org/' },
  { name: 'Code for KC', href: 'https://www.codeforkc.org/' },
  { name: 'The Beacon', href: 'https://kcbeacon.org/' },
]

export default async function AboutPage() {
  const jurisdictions = await getJurisdictions()
  const mo = jurisdictions.filter((j) => j.state === 'MO')
  const ks = jurisdictions.filter((j) => j.state === 'KS')

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link
        href="/briefing"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to briefing
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
        About this project
      </h1>

      <section className="mt-6 space-y-4 text-neutral-700 dark:text-neutral-300">
        <p className="leading-relaxed">
          KC Local Government News crawls public meeting agendas and minutes from
          Kansas City metro jurisdictions, summarizes them with AI, scores them for
          priority, and delivers a daily briefing. It is a rebuild of the 2021
          &ldquo;Local Govt Reporter&rdquo; effort. Every AI summary links back to
          its original government document.
        </p>
        <p className="leading-relaxed">
          Coverage spans both states in the metro, which have different open-records
          regimes: Missouri&apos;s{' '}
          <span className="font-medium text-neutral-900 dark:text-neutral-100">
            Sunshine Law
          </span>{' '}
          and the{' '}
          <span className="font-medium text-neutral-900 dark:text-neutral-100">
            Kansas Open Records Act
          </span>
          . Priority scoring is transparent and will become user-adjustable.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Jurisdictions covered
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <JurisdictionColumn title="Missouri (Sunshine Law)" items={mo} />
          <JurisdictionColumn title="Kansas (Open Records Act)" items={ks} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Partners
        </h2>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {PARTNERS.map(({ name, href }) => (
            <li key={name}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                {name}
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Contact
        </h2>
        <p className="mt-2">
          <a
            href="mailto:news@kclocalgov.news"
            className="inline-flex items-center gap-1.5 text-sm text-neutral-700 hover:text-blue-600 hover:underline dark:text-neutral-300 dark:hover:text-blue-400"
          >
            <Mail size={14} aria-hidden="true" />
            news@kclocalgov.news
          </a>
        </p>
      </section>
    </main>
  )
}

function JurisdictionColumn({
  title,
  items,
}: {
  title: string
  items: { id: string; name: string }[]
}) {
  return (
    <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        {title}
      </h3>
      <ul className="mt-2 space-y-1">
        {items.map((j) => (
          <li key={j.id}>
            <Link
              href={`/jurisdictions/${j.id}`}
              className="text-sm text-neutral-600 hover:text-blue-600 hover:underline dark:text-neutral-400 dark:hover:text-blue-400"
            >
              {j.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
