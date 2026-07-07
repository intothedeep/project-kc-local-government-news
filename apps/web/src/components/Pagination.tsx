'use client'
// Purpose: minimal Prev/Next pagination control for the "All recent" pane.
// Returns null when there is only one page — no wasted chrome for short lists.

interface PaginationProps {
  page: number
  pageCount: number
  onPageChange: (p: number) => void
}

export function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  // Single page or empty: no pagination chrome needed.
  if (pageCount <= 1) return null

  return (
    <nav aria-label="All meetings pagination" className="mt-4 flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors
          disabled:cursor-not-allowed disabled:opacity-40
          bg-neutral-100 text-neutral-700 hover:bg-neutral-200
          dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        ← Prev
      </button>

      <span
        aria-live="polite"
        className="text-sm text-neutral-500 dark:text-neutral-400"
      >
        Page {page} of {pageCount}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="Next page"
        className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors
          disabled:cursor-not-allowed disabled:opacity-40
          bg-neutral-100 text-neutral-700 hover:bg-neutral-200
          dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        Next →
      </button>
    </nav>
  )
}
