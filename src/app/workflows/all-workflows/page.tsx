export default function AllWorkflowsPage() {
  const { workflows: defaultWorkflows } = require("@/data/workflows");

  // Transform default workflows to summaries
  const summaries = defaultWorkflows
    .filter((w) => w.active !== false)
    .map((w) => ({
      id: w.id,
      name: w.title,
      active: w.status !== "draft",
      nodes: w.nodes ? w.nodes.length : 0,
      description: w.longDescription?.substring(0, 100),
    }));

  return (
    <main className="min-h-screen pt-16">
      <section className="relative py-12 lg:py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {/* Left: Workflow Grid */}
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-6">
                Workflow Catalogue
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {summaries.map((workflow) => (
                  <div className="group rounded-2xl overflow-hidden bg-[#111118] p-4 transition-all duration-300 hover:shadow-lg hover:shadow-indigo-500/20">
                    <div className="absolute top-2 left-2 rounded-xl bg-indigo-500/10 p-2">
                      <span className="text-xs font-medium text-indigo-400">
                        {workflow.active ? "Actif" : "Brouillon"}
                      </span>
                    </div>

                    <h3 className="text-lg font-medium text-white mb-2">{workflow.name}</h3>
                    <p className="text-sm text-gray-400 line-clamp-2">
                      {workflow.description || "Aucune description"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Featured/Selected */}
            <div className="space-y-6">
              <h3 className="text-xl font-medium text-indigo-300">
                Featured Workflows
              </h3>

              <div className="grid grid-cols-2 gap-3">
                {summaries
                  .filter((w) => w.active)
                  .slice(0, 6)
                  .map((workflow) => (
                    <div
                      key={workflow.id}
                      className="group rounded-xl border border-[#2a2a3a] p-4 transition-all duration-300 hover:border-indigo-500/20 hover:bg-indigo-500/10"
                    >
                      <h4 className="font-medium text-white">{workflow.name}</h4>
                      <p className="text-xs text-gray-400 mb-2">
                        {workflow.nodes} nœuds
                      </p>
                      <span className="text-indigo-400 text-sm">
                        Voir les détails
                      </span>
                    </div>
                  ))
              </div>
            </div>
          </div>

          {/* Info section */}
          <div className="mt-8 pt-8 border-t border-[#2a2a3a]">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <p className="text-sm text-gray-400">
                Total: {summaries.length}
              </p>
              <span className="text-indigo-400 text-sm">
                Gérer dans l'admin
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}