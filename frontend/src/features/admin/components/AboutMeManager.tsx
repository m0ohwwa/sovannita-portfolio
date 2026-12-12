"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { AlertBanner } from "@/features/admin/components/AdminUi";
import { LanguagesManager } from "@/features/admin/components/LanguagesManager";
import { useOptionalPageSave } from "@/features/admin/components/PageSaveProvider";

export function AboutMeManager() {
  const router = useRouter();
  const pageSave = useOptionalPageSave();
  const [aboutText, setAboutText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const initialText = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/about-me", { cache: "no-store" })
      .then(async (response) => {
        const json = (await response.json()) as {
          data?: { about_paragraphs?: string[] };
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          setError(json.error ?? "Failed to load About Me content.");
          return;
        }
        const content = json.data?.about_paragraphs?.join("\n\n") ?? "";
        initialText.current = content;
        setAboutText(content);
      })
      .catch(() => {
        if (active) setError("Network error while loading About Me content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const persistAboutText = useCallback(async () => {
    const about_paragraphs = aboutText
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    if (about_paragraphs.length === 0) {
      throw new Error("About Me content is required.");
    }

    const response = await fetch("/api/admin/about-me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ about_paragraphs }),
    });
    const json = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(json.error ?? "Failed to save About Me content.");
    }

    initialText.current = aboutText;
    setSuccess("About Me content saved successfully.");
    router.refresh();
  }, [aboutText, router]);

  useEffect(() => {
    if (!pageSave || loading || initialText.current === null) return;
    const key = "about-me:content";
    if (aboutText === initialText.current) {
      pageSave.removeSaveAction(key);
      return;
    }
    pageSave.registerSaveAction(key, {
      save: async () => {
        setError(null);
        setSuccess(null);
        try {
          await persistAboutText();
        } catch (saveError) {
          throw new Error(
            saveError instanceof Error
              ? saveError.message
              : "Network error while saving About Me content.",
          );
        }
      },
    });
  }, [aboutText, loading, pageSave, persistAboutText]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pageSave) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await persistAboutText();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Network error while saving About Me content.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-[14px] text-slate-500">Loading About Me...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[22px] font-semibold text-slate-900">About Me</h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Edit the paragraphs shown in the public About section.
        </p>
      </div>

      <AlertBanner error={error} success={success} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div>
          <label
            htmlFor="about-me-paragraphs"
            className="block text-[13px] font-medium text-slate-700"
          >
            About Me paragraphs
          </label>
          <textarea
            id="about-me-paragraphs"
            required
            rows={10}
            value={aboutText}
            onChange={(event) => setAboutText(event.target.value)}
            placeholder="Write your About Me content. Separate each paragraph with a blank line."
            className="mt-1 w-full rounded-lg border border-slate-200 px-3.5 py-3 text-[14px]"
          />
          <p className="mt-1 text-[12px] text-slate-500">
            Separate paragraphs with a blank line.
          </p>
        </div>

        {!pageSave && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save About Me"}</span>
          </button>
        )}
      </form>

      <section className="border-t border-slate-200 pt-6">
        <LanguagesManager embedded />
      </section>
    </div>
  );
}
