// Purpose: per-jurisdiction page — meetings grouped by committee, sorted date ASC.
// 2021 review requirements implemented here:
//   §2 group by committee/council
//   §3 show each meeting's purpose
//   §4 link to agenda (and minutes when present)
//   §5 sort dates ascending within each group
//   §6 back button + per-jurisdiction page
//   §7 contact mailto in footer
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Mail } from 'lucide-react'
import { getBriefingByJurisdiction, getJurisdictions } from '@/apis/getBriefing'
import { MeetingCard } from '@/components/MeetingCard'
import type { BriefingItem } from '@/types/briefing'

// Re-fetch from the live DB periodically so new summaries/scores appear without
// a rebuild (the pipeline persists out-of-band).
export const revalidate = 300

interface Props {
  params: Promise<{ id: string }>
}

export async function generateStaticParams() {
  const jurisdictions = await getJurisdictions()
  return jurisdictions.map((j) => ({ id: j.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const jurisdictions = await getJurisdictions()
  const j = jurisdictions.find((x) => x.id === id)
  if (!j) return { title: 'Not found — KC Local Gov News' }
  return {
    title: `${j.name} — KC Local Gov News`,
    description: `Public meeting history and upcoming agenda for ${j.name}.`,
  }
}

function groupByCommittee(items: BriefingItem[]): Map<string, BriefingItem[]> {
  const map = new Map<string, BriefingItem[]>()
  for (const item of items) {
    const group = map.get(item.committee) ?? []
    group.push(item)
    map.set(item.committee, group)
  }
  // Sort each group by date ascending (2021 review §5)
  for (const [, group] of map) {
    group.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
  }
  return map
}

export default async function JurisdictionPage({ params }: Props) {
  const { id } = await params
  const jurisdictions = await getJurisdictions()

  const jurisdiction = jurisdictions.find((j) => j.id === id)
  if (!jurisdiction) notFound()

  const items = await getBriefingByJurisdiction(id)
  const byCommittee = groupByCommittee(items)

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      {/* Back button (2021 review §6) */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/briefing"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to briefing
        </Link>
      </nav>

      {/* Jurisdiction header */}
      <header className="mb-8 space-y-1">
        <div className="flex items-baseline gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            {jurisdiction.name}
          </h1>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-400">
            {jurisdiction.state}
          </span>
        </div>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {jurisdiction.state === 'MO' ? 'Missouri Sunshine Law' : 'Kansas Open Records Act'} jurisdiction ·{' '}
          {items.length} meeting{items.length !== 1 ? 's' : ''}
        </p>
      </header>

      {/* Committee groups (2021 review §2) */}
      {byCommittee.size === 0 ? (
        <p className="text-neutral-500">No meetings found for this jurisdiction.</p>
      ) : (
        <div className="space-y-10">
          {[...byCommittee.entries()].map(([committee, meetings]) => (
            <section key={committee} aria-label={committee}>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {committee}
                <span className="text-sm font-normal text-neutral-400 dark:text-neutral-500">
                  ({meetings.length})
                </span>
              </h2>
              <ol className="space-y-4">
                {meetings.map((item) => (
                  <li key={item.meetingId}>
                    <MeetingCard item={item} showJurisdiction={false} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {/* Contact / mailto footer (2021 review §7) */}
      <footer className="mt-16 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <p className="flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          <Mail size={13} aria-hidden="true" />
          Questions or corrections?{' '}
          <a
            href="mailto:news@kclocalgov.news"
            className="ml-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            news@kclocalgov.news
          </a>
        </p>
      </footer>
    </main>
  )
}
