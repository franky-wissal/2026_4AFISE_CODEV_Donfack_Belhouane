import Link from "next/link";

export default function NotFound() {
  return (
    <main className="fixed inset-0 grid place-items-center bg-void p-6">
      <section className="gui-frame max-w-md px-6 py-5 text-center">
        <p className="font-title text-[10px] text-gold">ERREUR 404</p>
        <h1 className="mt-3 text-2xl">Cette pièce n&apos;existe pas dans l&apos;hôtel.</h1>
        <Link href="/" className="gui-button mt-5 justify-center">
          Retourner à l&apos;hôtel
        </Link>
      </section>
    </main>
  );
}
