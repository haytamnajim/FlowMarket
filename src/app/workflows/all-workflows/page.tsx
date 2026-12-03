import type { Metadata } from "next";
import Link from "next/link";
import { workflows } from "@/data/workflows";
import WorkflowCatalogItem from "@/components/WorkflowCatalogItem";

export const metadata: Metadata = {
  title: "Tous les workflows — FlowMarket",
  description:
    "Parcourez les 56 workflows n8n FlowMarket avec un aperçu visuel de chaque automatisation.",
};

export default function AllWorkflowsPage() {
  const sorted = [...workflows].sort((a, b) => a.title.localeCompare(b.title));
  const activeCount = sorted.filter((w) => w.status !== "draft").length;
  const nodeCount = sorted.reduce((total, w) => total + w.nodes, 0);

  return (
    <main className="min-h-screen pt-16 bg-[#0a0a0f]">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-[#0a0a0f] to-[#0a0a0f]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <Link
            href="/workflows"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-indigo-400 transition-colors mb-6"
          >
            ← Retour au catalogue
          </Link>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            Tous les <span className="gradient-text">workflows</span>
          </h1>
          <p className="mt-3 text-gray-400 max-w-2xl">
            Vue d&apos;ensemble des {sorted.length} automatisations importées depuis n8n,
            avec leurs aperçus visuels générés à partir des nœuds réels.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-gray-300">
              {sorted.length} workflows
            </span>
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-emerald-400">
              {activeCount} actifs
            </span>
            <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-indigo-300">
              {nodeCount} nœuds
            </span>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {sorted.map((workflow) => (
            <WorkflowCatalogItem
              key={workflow.id}
              id={workflow.id}
              slug={workflow.slug}
              name={workflow.title}
              active={workflow.status !== "draft"}
              nodes={workflow.nodes}
              description={workflow.description}
              image={workflow.image}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
