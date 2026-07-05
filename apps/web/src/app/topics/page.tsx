// Purpose: topic map page — jurisdiction × topic grid showing what each
// jurisdiction has been discussing in recent meetings. Data is the count of
// rule_tags fired across scored meetings in the last 30 days.
// Server Component; ISR every 5 minutes so pipeline updates surface without rebuild.
// WHY horizontal scroll on mobile: the grid has up to 10 topic columns; shrinking
// them below readability is worse than a scroll (2021 review: mobile responsiveness).
import type { Metadata } from 'next'
import { getTopicMap } from '@/apis/getTopicMap'
import { cn } from '@/lib/utils'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Topic Map — KC Local Gov News',
  description:
    'What topics are being discussed in Kansas City metro jurisdictions — a grid of jurisdictions by scored topic tags.',
}

export default async function TopicsPage() {
  const { topics, jurisdictions } = await getTopicMap()

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Topic Map
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          What&apos;s being discussed near you — a count of scored topic keywords across recent
          public meetings (last 30 days) by jurisdiction. Scroll horizontally on narrow screens.
        </p>
      </header>

      {topics.length === 0 || jurisdictions.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-neutral-500 dark:text-neutral-400">
            No topic data available for the last 30 days. Run the scoring pipeline to populate scores.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-sm">
            <thead>
              <tr>
                {/* Jurisdiction column header */}
                <th
                  scope="col"
                  className="sticky left-0 z-10 min-w-[160px] border-b-2 border-neutral-200 bg-white py-3 pr-4 text-left font-semibold text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300"
                >
                  Jurisdiction
                </th>
                {topics.map((topic) => (
                  <th
                    key={topic}
                    scope="col"
                    className="border-b-2 border-neutral-200 px-3 py-3 text-center font-medium text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
                  >
                    <span className="inline-block max-w-[80px] break-words leading-tight">
                      {topic}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jurisdictions.map((j, jIdx) => (
                <tr
                  key={j.id}
                  className={cn(
                    'border-b border-neutral-100 dark:border-neutral-800',
                    jIdx % 2 === 0
                      ? 'bg-white dark:bg-neutral-950'
                      : 'bg-neutral-50 dark:bg-neutral-900',
                  )}
                >
                  {/* Jurisdiction name — sticky so it stays visible on scroll */}
                  <th
                    scope="row"
                    className={cn(
                      'sticky left-0 z-10 py-3 pr-4 text-left font-medium',
                      'text-neutral-900 dark:text-neutral-100',
                      jIdx % 2 === 0
                        ? 'bg-white dark:bg-neutral-950'
                        : 'bg-neutral-50 dark:bg-neutral-900',
                    )}
                  >
                    <span className="block font-semibold">{j.name}</span>
                    <span className="text-xs font-normal text-neutral-400 dark:text-neutral-500">
                      {j.state}
                    </span>
                  </th>
                  {topics.map((topic) => {
                    const count = j.counts[topic] ?? 0
                    return (
                      <td
                        key={topic}
                        className="px-3 py-3 text-center tabular-nums"
                        aria-label={`${j.name} — ${topic}: ${count}`}
                      >
                        {count > 0 ? (
                          <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-md bg-blue-100 px-1.5 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                            {count}
                          </span>
                        ) : (
                          <span className="text-neutral-300 dark:text-neutral-700">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-neutral-400 dark:text-neutral-600">
            Counts reflect rule-based keyword matches across scored meetings published in the last 30 days.
            Topics are the top {topics.length} by total frequency.
          </p>
        </div>
      )}
    </main>
  )
}
