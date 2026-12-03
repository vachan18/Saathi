import { ShieldAlert } from 'lucide-react';

export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-12 text-slate-50">
      <section className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-xl">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold tracking-widest text-rose-400 uppercase">
          Engineering Foundation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          SAATHI 30
        </h1>
        <p className="mt-3 text-base text-slate-300">
          Your emergency. One action. A network of help.
        </p>
        <p className="mt-6 text-sm text-slate-400">
          Core repository, tooling, and CI/CD foundation ready for feature
          development.
        </p>
      </section>
    </main>
  );
}
