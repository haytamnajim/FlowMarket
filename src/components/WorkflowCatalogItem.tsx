import Link from "next/link";

interface WorkflowCatalogItemProps {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  nodes: number;
  description: string;
  image?: string;
}

export default function WorkflowCatalogItem({
  slug,
  name,
  active,
  nodes,
  description,
  image,
}: WorkflowCatalogItemProps) {
  return (
    <Link
      href={`/workflows/${slug}`}
      className="group rounded-2xl overflow-hidden bg-[#101018] border border-white/10 transition-all duration-300 hover:border-indigo-500/40 hover:shadow-2xl hover:shadow-indigo-500/20 hover:-translate-y-0.5"
    >
      <div className="relative aspect-[16/9] bg-[#0a0a0f] overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-3xl text-indigo-400/40">
            ⚡
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#101018] via-transparent to-transparent pointer-events-none" />

        <div className="absolute top-2 left-2 rounded-lg bg-black/60 backdrop-blur px-2 py-1">
          <span
            className={`text-[11px] font-semibold ${
              active ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {active ? "Actif" : "Brouillon"}
          </span>
        </div>

        <div className="absolute bottom-2 right-2 rounded-lg bg-black/60 backdrop-blur px-2 py-1 text-[11px] text-white">
          {nodes} {nodes === 1 ? "nœud" : "nœuds"}
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-semibold text-white mb-1 line-clamp-2 group-hover:text-indigo-300 transition-colors">
          {name}
        </h3>
        <p className="text-xs text-gray-400 line-clamp-2">{description}</p>
      </div>
    </Link>
  );
}
