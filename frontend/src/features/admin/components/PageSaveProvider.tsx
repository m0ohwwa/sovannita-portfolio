"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Loader2, Save } from "lucide-react";
import { AlertBanner } from "@/features/admin/components/AdminUi";

interface PageSaveAction {
  save: () => Promise<void>;
  order?: number;
}

interface PageSaveContextValue {
  registerSaveAction: (key: string, action: PageSaveAction) => void;
  removeSaveAction: (key: string) => void;
  resolveId: (id: string) => string;
  setResolvedId: (temporaryId: string, savedId: string) => void;
}

const PageSaveContext = createContext<PageSaveContextValue | null>(null);

export function useOptionalPageSave() {
  return useContext(PageSaveContext);
}

export function PageSaveProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const actionsRef = useRef(new Map<string, PageSaveAction>());
  const resolvedIdsRef = useRef(new Map<string, string>());
  const [actionKeys, setActionKeys] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const registerSaveAction = useCallback(
    (key: string, action: PageSaveAction) => {
      actionsRef.current.set(key, action);
      setActionKeys([...actionsRef.current.keys()]);
      setError(null);
      setSuccess(null);
    },
    [],
  );

  const removeSaveAction = useCallback((key: string) => {
    actionsRef.current.delete(key);
    setActionKeys([...actionsRef.current.keys()]);
  }, []);

  const resolveId = useCallback((id: string) => {
    let resolvedId = id;
    while (resolvedIdsRef.current.has(resolvedId)) {
      resolvedId = resolvedIdsRef.current.get(resolvedId)!;
    }
    return resolvedId;
  }, []);

  const setResolvedId = useCallback(
    (temporaryId: string, savedId: string) => {
      resolvedIdsRef.current.set(temporaryId, resolveId(savedId));
    },
    [resolveId],
  );

  const saveAll = async () => {
    if (saving || actionsRef.current.size === 0) return;

    setSaving(true);
    setError(null);
    setSuccess(null);
    const actions = [...actionsRef.current.entries()].sort(
      (left, right) =>
        (left[1].order ?? 50) - (right[1].order ?? 50),
    );
    let completed = 0;

    try {
      for (const [key, action] of actions) {
        await action.save();
        if (actionsRef.current.get(key) === action) {
          actionsRef.current.delete(key);
        }
        completed += 1;
        setActionKeys([...actionsRef.current.keys()]);
      }

      if (actionsRef.current.size === 0) {
        setSuccess("All page changes saved successfully.");
      } else {
        setError("Some changes were edited while saving. Click Save again.");
      }
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : "An unexpected error occurred.";
      setError(
        completed > 0
          ? `Saved ${completed} change(s). Remaining changes are still pending. ${message}`
          : message,
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (actionKeys.length === 0) return;

    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [actionKeys.length]);

  const contextValue = useMemo(
    () => ({ registerSaveAction, removeSaveAction, resolveId, setResolvedId }),
    [registerSaveAction, removeSaveAction, resolveId, setResolvedId],
  );

  return (
    <PageSaveContext.Provider value={contextValue}>
      {children}
      <div className="sticky bottom-4 z-40 mt-6 flex flex-col items-end gap-3">
        <AlertBanner error={error} success={success} />
        <button
          type="button"
          onClick={saveAll}
          disabled={saving || actionKeys.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-5 py-3 text-[14px] font-medium text-white shadow-lg transition hover:bg-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save"}</span>
        </button>
      </div>
    </PageSaveContext.Provider>
  );
}
