'use client'
// Purpose: two-column layout for the briefing — LEFT = approved "Selected" items,
// RIGHT = full filtered pool paginated 50/page.
// Responsive: stacked at < md, side-by-side at ≥ md.
import type { BriefingItem } from '@/types/briefing'
import { MeetingList } from '@/components/MeetingList'
import { Pagination } from '@/components/Pagination'
import { PAGE_SIZE, pageCount, paginate } from '@/lib/pagination'

interface SplitPaneProps {
  selected: BriefingItem[]
  all: BriefingItem[]
  page: number
  onPageChange: (p: number) => void
  maxTotal: number
  showJurisdiction: boolean
}

export function SplitPane({
  selected,
  all,
  page,
  onPageChange,
  maxTotal,
  showJurisdiction,
}: SplitPaneProps) {
  const count = pageCount(all.length, PAGE_SIZE)
  const pageSlice = paginate(all, page, PAGE_SIZE)

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* LEFT — approved items only; not paginated */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-800 dark:text-neutral-200">
          Selected{' '}
          <span className="text-sm font-normal text-neutral-500 dark:text-neutral-400">
            (delivering)
          </span>
          <span className="ml-2 inline-flex h-5 items-center rounded-full bg-blue-100 px-2 text-xs font-semibold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
            {selected.length}
          </span>
        </h2>
        <MeetingList
          items={selected}
          showJurisdiction={showJurisdiction}
          maxTotal={maxTotal}
          ariaLabel="Selected meeting items sorted by priority"
          emptyLabel="No approved items match the current filters."
        />
      </section>

      {/* RIGHT — full filtered pool, paginated */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-neutral-800 dark:text-neutral-200">
          All recent{' '}
          <span className="ml-2 inline-flex h-5 items-center rounded-full bg-neutral-100 px-2 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {all.length}
          </span>
        </h2>
        <MeetingList
          items={pageSlice}
          showJurisdiction={showJurisdiction}
          maxTotal={maxTotal}
          ariaLabel="All meeting items sorted by priority"
          emptyLabel="No items match the current filters."
        />
        <Pagination page={page} pageCount={count} onPageChange={onPageChange} />
      </section>
    </div>
  )
}
