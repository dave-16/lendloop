"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

const CATEGORIES = [
  "Power Tools",
  "Hand Tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Cleaning",
  "Automotive",
  "Other",
];

const CONDITIONS = ["Like New", "Good", "Fair"];

type Tool = {
  _id: Id<"tools">;
  name: string;
  category: string;
  condition: string;
  description: string;
};

type Props = {
  tool: Tool;
  onClose: () => void;
};

export default function EditToolForm({
  tool,
  onClose,
}: Props) {
  const updateTool = useMutation(api.tools.update);

  const [name, setName] = useState(tool.name);
  const [category, setCategory] = useState(tool.category);
  const [condition, setCondition] = useState(tool.condition);
  const [description, setDescription] = useState(
    tool.description
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      await updateTool({
        toolId: tool._id,
        name: name.trim(),
        category,
        condition,
        description: description.trim(),
      });

      onClose();
    } catch (err) {
      console.error("Tool update failed", err);
      setError("Unable to update this tool. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-600 bg-transparent p-3";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-4 rounded-lg border border-gray-700 p-4"
    >
      <h3 className="text-lg font-semibold">
        Edit tool
      </h3>

      <label className="block">
        <span className="mb-1 block text-sm">
          Tool name
        </span>

        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          minLength={2}
          maxLength={100}
          required
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">
          Category
        </span>

        <select
          className={inputClass}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">
          Condition
        </span>

        <select
          className={inputClass}
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          required
        >
          {CONDITIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm">
          Description
        </span>

        <textarea
          className={inputClass}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          minLength={5}
          maxLength={1000}
          rows={4}
          required
        />
      </label>

      <p className="text-xs text-gray-400">
        {description.length}/1000 characters
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-white px-4 py-2 font-medium text-black disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save changes"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          className="rounded-lg border border-gray-600 px-4 py-2 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}