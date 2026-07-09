import Link from 'next/link';

// Landing pública (indexable). Las páginas por convocatoria/guía viven en
// app/convocatorias/[slug] y app/guias/[slug] con ISR (ver docs/05-seo-okrs.md).
export default function HomePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Aprueba tu examen de Estado con un tutor de IA a tu lado
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600 dark:text-neutral-300">
        Simulacros CNSC/SIMO actualizados, explicaciones con el artículo legal exacto y una
        predicción honesta de tu probabilidad de aprobar.
      </p>
      <div className="mt-8 flex justify-center gap-4">
        <Link
          href="/simulacro-gratis"
          className="rounded-xl bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700"
        >
          Prueba un simulacro gratis
        </Link>
        <Link
          href="/planes"
          className="rounded-xl border border-neutral-300 px-6 py-3 font-semibold dark:border-neutral-600"
        >
          Ver planes
        </Link>
      </div>
    </main>
  );
}
