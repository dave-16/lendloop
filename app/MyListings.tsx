"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function MyListings() {
  const tools = useQuery(api.tools.listMine);

  if (tools === undefined) {
    return (
      <p className="mt-8 text-gray-400">
        Loading your listings...
      </p>
    );
  }

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          My listings
        </h2>

        <span className="text-sm text-gray-400">
          {tools.length} {tools.length === 1 ? "tool" : "tools"}
        </span>
      </div>

      {tools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
          <p className="font-medium">
            You have no listings yet.
          </p>

          <p className="mt-2 text-sm text-gray-400">
            List your first tool to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <article
              key={tool._id}
              className="rounded-xl border border-gray-700 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold">
                  {tool.name}
                </h3>

                <span
                  className={`rounded-full px-3 py-1 text-xs ${
                    tool.isAvailable
                      ? "bg-green-500/10 text-green-500"
                      : "bg-orange-500/10 text-orange-500"
                  }`}
                >
                  {tool.isAvailable
                    ? "Available"
                    : "Unavailable"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-gray-700 px-2 py-1 text-xs">
                  {tool.category}
                </span>

                <span className="rounded-md border border-gray-700 px-2 py-1 text-xs">
                  {tool.condition}
                </span>
              </div>

              <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-400">
                {tool.description}
              </p>

              <div className="mt-4 border-t border-gray-800 pt-3">
                <p className="text-xs text-gray-500">
                  Listed on{" "}
                  {new Date(tool.createdAt).toLocaleDateString()}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}