"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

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

export default function CreateToolForm() {
  const createTool = useMutation(api.tools.create);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await createTool({
        name: name.trim(),
        category,
        condition,
        description: description.trim(),
      });

      setName("");
      setCategory("");
      setCondition("");
      setDescription("");
      setSuccess("Tool listed successfully!");
    } catch (err) {
      console.error("Tool creation failed", err);
      setError("Unable to list your tool. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-600 bg-transparent p-3";

  return (
    <section className="mt-8 max-w-xl rounded-xl border border-gray-700 p-6">
      <h2 className="mb-2 text-xl font-semibold">
        List a tool
      </h2>

      <p className="mb-6 text-sm text-gray-400">
        Share a tool with your neighborhood.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="tool-name" className="mb-1 block">
            Tool name
          </label>

          <input
            id="tool-name"
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bosch Power Drill"
            minLength={2}
            maxLength={100}
            required
          />
        </div>

        <div>
          <label htmlFor="tool-category" className="mb-1 block">
            Category
          </label>

          <select
            id="tool-category"
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>

            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tool-condition" className="mb-1 block">
            Condition
          </label>

          <select
            id="tool-condition"
            className={inputClass}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            required
          >
            <option value="">Select condition</option>

            {CONDITIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tool-description" className="mb-1 block">
            Description
          </label>

          <textarea
            id="tool-description"
            className={inputClass}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your tool and its condition..."
            minLength={5}
            maxLength={1000}
            rows={4}
            required
          />

          <p className="mt-1 text-xs text-gray-400">
            {description.length}/1000 characters
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="text-sm text-green-500">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-white px-4 py-3 font-medium text-black disabled:opacity-50"
        >
          {loading ? "Listing tool..." : "List tool"}
        </button>
      </form>
    </section>
  );
}