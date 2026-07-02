// Purpose: MVP home placeholder. The 2021 review asked for a front-and-center
// entry point to the news repository — this scaffold reserves that CTA slot.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        KC Local Government News
      </h1>
      <p className="text-lg text-neutral-600 dark:text-neutral-400">
        AI-summarized meetings from Kansas City metro jurisdictions. Every
        summary links to its source document.
      </p>
      <div>
        <a
          href="/briefing"
          className="inline-flex items-center rounded-md bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
        >
          View the briefing
        </a>
      </div>
    </main>
  );
}
