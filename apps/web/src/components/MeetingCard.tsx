// Purpose: single meeting card — displays all required 2021-review fields:
//   committee, title, date, purpose, agenda/minutes links, source link (mandatory),
//   AI summary (when present), and transparent score breakdown.
// Server Component — no client state needed for display.
// WHY URGENT_TOPIC_RISK_THRESHOLD here: badge is data-driven from the score
// stored in the DB; threshold is the single shared constant from @kc/domain.
import Link from 'next/link'
import { ExternalLink, FileText, ClipboardList, Calendar } from 'lucide-react'
import type { BriefingItem } from '@/types/briefing'
import { Badge } from '@/components/ui/Badge'
import { ScoreMeter } from '@/components/ScoreMeter'
import { cn } from '@/lib/utils'
import { URGENT_TOPIC_RISK_THRESHOLD } from '@kc/domain'

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(iso))
}

function isFuture(iso: string): boolean {
  return new Date(iso) > new Date()
}

function formatPublished(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso))
}

const reviewVariant: Record<BriefingItem['reviewStatus'], 'success' | 'warning' | 'danger'> = {
  approved: 'success',
  pending: 'warning',
  flagged: 'danger',
}

interface MeetingCardProps {
  item: BriefingItem
  showJurisdiction?: boolean
  compact?: boolean
  /** Max possible weighted total under the active weights (for the "/ N" caption). */
  maxTotal?: number
}

export function MeetingCard({
  item,
  showJurisdiction = true,
  compact = false,
  maxTotal,
}: MeetingCardProps) {
  const upcoming = isFuture(item.startsAt)
  const isHighRisk = item.score.factors.topicRisk >= URGENT_TOPIC_RISK_THRESHOLD

  return (
    <article
      className={cn(
        'rounded-xl border border-neutral-200 bg-white p-5',
        'dark:border-neutral-800 dark:bg-neutral-900',
        'flex flex-col gap-4',
      )}
      aria-label={item.title}
    >
      {/* Header row */}
      <header className="flex flex-wrap items-start gap-2">
        <div className="flex-1 space-y-1">
          {showJurisdiction && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/jurisdictions/${item.jurisdictionId}`}
                className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                {item.jurisdictionName}
              </Link>
              <Badge variant="state">{item.state}</Badge>
            </div>
          )}
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {item.committee}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {isHighRisk && (
            <Badge variant="danger" className="font-semibold">
              🚨 High risk
            </Badge>
          )}
          {upcoming && (
            <Badge variant="success">Upcoming</Badge>
          )}
          <Badge variant={reviewVariant[item.reviewStatus]}>
            {item.reviewStatus}
          </Badge>
        </div>
      </header>

      {/* Title */}
      <h2 className="text-base font-semibold leading-snug text-neutral-900 dark:text-neutral-100 sm:text-lg">
        {item.title}
      </h2>

      {/* Date + purpose */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          <Calendar size={13} aria-hidden="true" />
          <time dateTime={item.startsAt}>{formatDate(item.startsAt)}</time>
        </div>
        {item.publishedAt && (
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            Agenda published{' '}
            <time dateTime={item.publishedAt}>{formatPublished(item.publishedAt)}</time>
          </p>
        )}
        {item.purpose && (
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {item.purpose}
          </p>
        )}
      </div>

      {/* Score */}
      <section aria-label="Priority score">
        <ScoreMeter score={item.score} compact={compact} maxTotal={maxTotal} />
      </section>

      {/* Summary + source */}
      {item.summary && (
        <section aria-label="AI summary">
          <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            {item.summary}
          </p>
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            aria-label="Source document (opens in new tab)"
          >
            <ExternalLink size={11} aria-hidden="true" />
            Source document
          </a>
        </section>
      )}

      {/* Links footer */}
      <footer className="flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
        {!item.summary && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            aria-label="Source document (opens in new tab)"
          >
            <ExternalLink size={11} aria-hidden="true" />
            Source
          </a>
        )}
        {item.agendaUrl && (
          <a
            href={item.agendaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:underline dark:text-neutral-400"
            aria-label="Meeting agenda (opens in new tab)"
          >
            <ClipboardList size={11} aria-hidden="true" />
            Agenda
          </a>
        )}
        {item.minutesUrl && (
          <a
            href={item.minutesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:underline dark:text-neutral-400"
            aria-label="Meeting minutes (opens in new tab)"
          >
            <FileText size={11} aria-hidden="true" />
            Minutes
          </a>
        )}
      </footer>
    </article>
  )
}
