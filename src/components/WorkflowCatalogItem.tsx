"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

interface WorkflowCatalogItemProps {
  id: string;
  name: string;
  active: boolean;
  nodes: number;
  description: string;
  image?: string;
}

export default function WorkflowCatalogItem({
  id,
  name,
  active,
  nodes,
  description,
}: WorkflowCatalogItemProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Link
      href={`/workflows/${id}`}
      className={`group rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/20 ${isHovered ? 'scale-[1.02]' : ''}`}

      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative aspect-[4/3] bg-[#111118]">
        {/* Thumbnail badge for active/draft */}
        <div className="absolute top-2 left-2 rounded-xl bg-indigo-500/10 p-1.5">
          <span className="text-xs font-medium text-indigo-400">
            {active ? "Actif" : "Brouillon"}
          </span>
        </div>

        {/* Placeholder image */}
        <Image
          src="/workflow-placeholder.svg"
          alt={name}
          width={400}
          height={300}
          className="w-full h-48 object-cover transition-opacity duration-300 group-hover:opacity-80"
          placeholder
          blurDataURL={`
            data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23374151'/%3E%3Ctext x='200' y='150' fill='%236b7280' font-size='18' font-family='sans-serif' text-anchor='middle'%3E${name.charAt(0).toUpperCase()}…%3C/text%3E%3C/svg%3E`
          }
        />

        {/* Node count badge at bottom-right */}
        <div className="absolute bottom-2 right-2 flex items-center gap-2 bg-black/50 px-2 py-1 rounded text-xs text-white">
          <span>{nodes}</span> {nodes === 1 ? "noeud" : "noeuds"}
        </div>
      </div>

      <div className="p-5">
        <h3 className="font-medium text-white mb-1 line-clamp-2">
          {name}
        </h3>
        <p className="text-xs text-gray-400 line-clamp-1">
          {description}
        </p>
      </div>
    </Link>
  );
}