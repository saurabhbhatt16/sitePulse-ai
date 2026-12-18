import AuditForm from "@/components/audit/AuditForm";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-12 font-sans dark:bg-black sm:px-6 lg:px-8">
      <main className="w-full max-w-2xl">
        <header className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            SitePulse AI
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
            Audit your online presence
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Choose a website URL or tell us about your business. We&apos;ll turn
            the signals into a growth score and revenue simulation.
          </p>
        </header>
        <AuditForm />
      </main>
    </div>
  );
}
