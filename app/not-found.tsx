import Link from "next/link";
export default function NotFound() {
  return (
    <main className="bg-blueprint grid min-h-screen place-items-center px-5 text-center text-white">
      <div>
        <p className="font-mono text-pulse">ERROR 404</p>
        <h1 className="mt-3 font-display text-4xl font-bold">Page not found</h1>
        <Link href="/" className="btn-signal mt-8">Back to home</Link>
      </div>
    </main>
  );
}
