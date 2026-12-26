"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { AlertBanner, StorageUploader } from "@/features/admin/components/AdminUi";
import { useOptionalPageSave } from "@/features/admin/components/PageSaveProvider";

interface SectionIconEditorProps {
  sectionKey: string;
  label: string;
  initialUrl?: string;
}

export function SectionIconEditor({
  sectionKey,
  label,
  initialUrl = "",
}: SectionIconEditorProps) {
  const router = useRouter();
  const pageSave = useOptionalPageSave();
  const [iconUrl, setIconUrl] = useState(initialUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const savedIconUrl = useRef(initialUrl);

  const persistIcon = useCallback(
    async (url: string) => {
      const res = await fetch("/api/admin/section-icons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section_key: sectionKey, icon_url: url.trim() }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to save icon.");
      }

      savedIconUrl.current = url;
      setSuccess("Icon saved.");
      router.refresh();
    },
    [router, sectionKey],
  );

  useEffect(() => {
    if (!pageSave) return;
    const key = `section-icon:${sectionKey}`;
    if (iconUrl === savedIconUrl.current) {
      pageSave.removeSaveAction(key);
      return;
    }
    pageSave.registerSaveAction(key, {
      save: () => persistIcon(iconUrl),
    });
  }, [iconUrl, pageSave, persistIcon, sectionKey]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await persistIcon(iconUrl);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Network error saving icon.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <AlertBanner error={error} success={success} />

      <div className="flex items-center gap-3">
        <span
          data-transparent-icon
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100"
        >
          {iconUrl.trim() ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={iconUrl.trim()} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[10px] text-slate-400">Default</span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <label
            htmlFor={`icon-${sectionKey}`}
            className="block text-[13px] font-medium text-slate-700"
          >
            {label}
          </label>
          <input
            id={`icon-${sectionKey}`}
            type="url"
            value={iconUrl}
            onChange={(e) => setIconUrl(e.target.value)}
            placeholder="https://... (leave empty to use the default icon)"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px]"
          />
          <div className="mt-2">
            <StorageUploader
              folder="icons"
              accept="image/jpeg,image/png,image/webp"
              label="Upload Icon"
              currentUrl={iconUrl}
              onUploaded={(url) => setIconUrl(url)}
            />
          </div>
        </div>
      </div>

      {!pageSave && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? "Saving..." : "Save Icon"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
