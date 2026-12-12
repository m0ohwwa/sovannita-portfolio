"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { AlertBanner } from "@/features/admin/components/AdminUi";
import { FrameStyleControls } from "@/features/customization/components/FrameStyleControls";
import { FrameStyle } from "@/shared/components/FrameStyle";
import type { HeroFrameStyle, HeroShadowStyle } from "@/shared/lib/hero-media";
import { useOptionalPageSave } from "@/features/admin/components/PageSaveProvider";

interface SectionFrameEditorProps {
  sectionKey: string;
  title?: string;
}

export function SectionFrameEditor({
  sectionKey,
  title = "Section Frame Style",
}: SectionFrameEditorProps) {
  const router = useRouter();
  const pageSave = useOptionalPageSave();
  const [frameStyle, setFrameStyle] = useState<HeroFrameStyle>("none");
  const [shadowStyle, setShadowStyle] = useState<HeroShadowStyle>("none");
  const [shadowColor, setShadowColor] = useState("#4F46E5");
  const [borderColor1, setBorderColor1] = useState("#22D3EE");
  const [borderColor2, setBorderColor2] = useState("#A855F7");
  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const savedSettings = useRef({
    frameStyle: "none" as HeroFrameStyle,
    shadowStyle: "none" as HeroShadowStyle,
    shadowColor: "#4F46E5",
    borderColor1: "#22D3EE",
    borderColor2: "#A855F7",
  });

  const persistSettings = useCallback(
    async (settings: typeof savedSettings.current) => {
      const res = await fetch("/api/admin/section-frames", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section_key: sectionKey,
          frame_style: settings.frameStyle,
          shadow_style: settings.shadowStyle,
          shadow_color: settings.shadowColor,
          border_color_1: settings.borderColor1,
          border_color_2: settings.borderColor2,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to save frame style.");
      }

      savedSettings.current = settings;
      setSuccess("Frame style saved.");
      router.refresh();
    },
    [router, sectionKey],
  );

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(
          `/api/admin/section-frames?section_key=${encodeURIComponent(sectionKey)}`,
          { cache: "no-store" },
        );
        const json = (await res.json()) as {
          data?: {
            frame_style?: HeroFrameStyle;
            shadow_style?: HeroShadowStyle;
            shadow_color?: string;
            border_color_1?: string;
            border_color_2?: string;
          } | null;
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(json.error ?? "Failed to load frame style.");
          return;
        }
        if (json.data) {
          setFrameStyle(json.data.frame_style ?? "none");
          setShadowStyle(json.data.shadow_style ?? "none");
          setShadowColor(json.data.shadow_color ?? "#4F46E5");
          setBorderColor1(json.data.border_color_1 ?? "#22D3EE");
          setBorderColor2(json.data.border_color_2 ?? "#A855F7");
          savedSettings.current = {
            frameStyle: json.data.frame_style ?? "none",
            shadowStyle: json.data.shadow_style ?? "none",
            shadowColor: json.data.shadow_color ?? "#4F46E5",
            borderColor1: json.data.border_color_1 ?? "#22D3EE",
            borderColor2: json.data.border_color_2 ?? "#A855F7",
          };
        }
        setSettingsLoaded(true);
      } catch {
        if (active) setError("Network error loading frame style.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [sectionKey]);

  useEffect(() => {
    if (!pageSave || !settingsLoaded) return;
    const settings = {
      frameStyle,
      shadowStyle,
      shadowColor,
      borderColor1,
      borderColor2,
    };
    const key = `section-frame:${sectionKey}`;
    if (JSON.stringify(settings) === JSON.stringify(savedSettings.current)) {
      pageSave.removeSaveAction(key);
      return;
    }
    pageSave.registerSaveAction(key, {
      save: () => persistSettings(settings),
    });
  }, [
    pageSave,
    settingsLoaded,
    sectionKey,
    frameStyle,
    shadowStyle,
    shadowColor,
    borderColor1,
    borderColor2,
    persistSettings,
  ]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    if (!settingsLoaded) {
      setError("Frame style has not loaded. Reload the page and try again.");
      setSaving(false);
      return;
    }
    try {
      await persistSettings({
        frameStyle,
        shadowStyle,
        shadowColor,
        borderColor1,
        borderColor2,
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Network error saving frame style.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <AlertBanner error={error} success={success} />

      <FrameStyleControls
        title={title}
        shape={frameStyle}
        shadow={shadowStyle}
        shadowColor={shadowColor}
        borderColor1={borderColor1}
        borderColor2={borderColor2}
        onChangeShape={(v) => {
          setFrameStyle(v);
          setSuccess(null);
        }}
        onChangeShadow={(v) => {
          setShadowStyle(v);
          setSuccess(null);
        }}
        onChangeShadowColor={(v) => {
          setShadowColor(v);
          setSuccess(null);
        }}
        onChangeBorderColor1={(v) => {
          setBorderColor1(v);
          setSuccess(null);
        }}
        onChangeBorderColor2={(v) => {
          setBorderColor2(v);
          setSuccess(null);
        }}
      />

      <div className="pt-2">
        <p className="mb-2 text-[12px] font-medium text-slate-600">
          Live Frame Preview
        </p>
        <FrameStyle
          shape={frameStyle}
          shadow={shadowStyle}
          shadowColor={shadowColor}
          borderColor1={borderColor1}
          borderColor2={borderColor2}
          className="mx-auto max-w-md bg-slate-50"
          innerClassName="p-5 text-center"
        >
          <div>
            <p className="text-[14px] font-semibold text-slate-800">
              {title} Preview
            </p>
            <p className="mt-1 text-[12px] text-slate-500">
              Style: {frameStyle} • Shadow: {shadowStyle}
            </p>
          </div>
        </FrameStyle>
      </div>

      {!pageSave && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || !settingsLoaded || saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>
              {saving
                ? "Saving..."
                : settingsLoaded
                  ? "Save Frame Style"
                  : "Settings unavailable"}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
