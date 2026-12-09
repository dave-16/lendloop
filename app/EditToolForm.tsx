"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import ToolImageUpload from "./ToolImageUpload";

const CATEGORIES = ["Power Tools", "Hand Tools", "Garden", "Kitchen", "Camping", "Cleaning", "Automotive", "Other"];
const CONDITIONS = ["Like New", "Good", "Fair"];
type UploadedImage = { storageId: Id<"_storage">; imageUrl: string | null };
type Tool = { _id: Id<"tools">; name: string; category: string; condition: string; description: string; imageStorageId?: Id<"_storage">; imageUrl?: string | null };
type Props = { tool: Tool; onClose: () => void };
const field = "mt-2 w-full rounded-xl border border-[#E8E5DC] bg-[#FAF9F6] px-4 py-3 text-sm outline-none focus:border-[#D6A300] focus:ring-2 focus:ring-[#FFC400]/20";

export default function EditToolForm({ tool, onClose }: Props) {
  const updateTool = useMutation(api.tools.update);
  const removeUnusedImage = useMutation(api.images.removeUnusedImage);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const busy = useRef(false);
  const uploadBusy = useRef(false);
  const originalImageId = useRef(tool.imageStorageId);
  const [name, setName] = useState(tool.name);
  const [category, setCategory] = useState(tool.category);
  const [condition, setCondition] = useState(tool.condition);
  const [description, setDescription] = useState(tool.description);
  const [image, setImage] = useState<UploadedImage | null>(() => tool.imageStorageId ? { storageId: tool.imageStorageId, imageUrl: tool.imageUrl ?? null } : null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const locked = uploading || loading;
  const valid = name.trim().length >= 2 && name.trim().length <= 100 && CATEGORIES.includes(category) && CONDITIONS.includes(condition) && description.trim().length >= 5 && description.trim().length <= 1000;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = overflow; };
  }, []);

  async function cancel() {
    if (busy.current || uploadBusy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      if (image && image.storageId !== originalImageId.current) {
        await removeUnusedImage({ storageId: image.storageId });
      }
    } catch (err) {
      console.warn("Unused image cleanup failed", err);
    } finally { onClose(); }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current || uploadBusy.current || !valid) return;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      await updateTool({ toolId: tool._id, name: name.trim(), category, condition, description: description.trim(),
        ...(image && image.storageId !== originalImageId.current ? { imageStorageId: image.storageId } : {}),
        ...(!image && originalImageId.current ? { removeImage: true } : {}),
      });
      onClose();
    } catch (err) {
      console.error("Tool update failed", err);
      setError("Unable to update this tool. Please try again.");
      busy.current = false;
      setLoading(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby={title} onCancel={e => { e.preventDefault(); void cancel(); }} onClick={e => { if (e.target === e.currentTarget) void cancel(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-24px)] max-w-4xl overflow-y-auto rounded-[28px] border-0 bg-white p-0 text-[#171717] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
      <div>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E8E5DC] bg-white px-6 py-4">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Your toolbox</p><h2 id={title} className="mt-1 text-xl font-semibold">Edit listing</h2></div>
          <button type="button" aria-label="Close edit dialog" disabled={locked} onClick={() => void cancel()} className="h-10 w-10 rounded-full bg-[#F3F1EB] text-xl disabled:opacity-50">×</button>
        </header>
        <form onSubmit={handleSubmit} className="grid gap-6 p-5 sm:p-7 md:grid-cols-2">
          <div><ToolImageUpload value={image} onChange={setImage} onUploadingChange={value => { uploadBusy.current = value; setUploading(value); }} disabled={loading}/><p className="mt-4 rounded-xl bg-[#FFF7DC] p-4 text-xs leading-6 text-neutral-700">Photo changes are applied when you save. Existing loans and reservations will remain unchanged.</p></div>
          <div className="space-y-5">
            <fieldset disabled={loading} className="space-y-5">
              <label className="block text-sm font-semibold">Tool name<input className={field} value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} required/></label>
              <label className="block text-sm font-semibold">Category<select className={field} value={category} onChange={e => setCategory(e.target.value)} required>{CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-sm font-semibold">Condition<select className={field} value={condition} onChange={e => setCondition(e.target.value)} required>{CONDITIONS.map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-sm font-semibold">Description<textarea className={field} value={description} onChange={e => setDescription(e.target.value)} minLength={5} maxLength={1000} rows={5} required/><span className="mt-1 block text-right text-xs font-normal text-neutral-500">{description.length}/1000</span></label>
            </fieldset>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={locked || !valid} className="w-full rounded-full bg-[#FFC400] px-5 py-4 text-sm font-semibold hover:bg-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Saving..." : uploading ? "Uploading photograph..." : "Save changes ↗"}</button>
            <button type="button" disabled={locked} onClick={() => void cancel()} className="w-full rounded-full border border-[#E8E5DC] py-3 text-sm font-medium disabled:opacity-50">Cancel</button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
