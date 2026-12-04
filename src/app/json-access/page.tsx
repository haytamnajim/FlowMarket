import { Suspense } from "react";
import JsonAccessForm from "./JsonAccessForm";

export const dynamic = "force-dynamic";

export default function JsonAccessPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-4 py-12">Chargement…</main>}>
      <JsonAccessForm />
    </Suspense>
  );
}
