"use client";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import useUtcDate from "./hooks/useUtcDate";
export default function PublicToolList() {
  const refreshDate = useUtcDate();

const tools = useQuery(api.tools.listPublic, {
  refreshDate,
});

  if (tools === undefined) return <p className="mt-6">Loading tools...</p>;
  if (tools.length === 0) return <p className="mt-6">No tools listed yet.</p>;

  return (
    <ul className="mt-6 space-y-2">
      {tools.map((tool) => (
        <li key={tool._id} className="rounded border border-gray-700 p-3">
          <span className="font-medium">{tool.name}</span>
          <span className="ml-2 text-sm text-gray-400">{tool.category}</span>
        </li>
      ))}
    </ul>
  );
}