"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalPageSave } from "@/features/admin/components/PageSaveProvider";

export function useAdminResource<T extends { id: string }>(endpoint: string) {
  const pageSave = useOptionalPageSave();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const draftIds = useRef(new Set<string>());

  const resolveCategoryIds = (payload: Record<string, unknown>) => {
    const resolvedPayload = { ...payload };
    for (const key of ["category_id", "experience_category_id"]) {
      const value = resolvedPayload[key];
      if (typeof value === "string" && pageSave) {
        resolvedPayload[key] = pageSave.resolveId(value);
      }
    }
    return resolvedPayload;
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      const json = (await res.json()) as { data?: T[]; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to load records.");
        return;
      }
      setItems(json.data ?? []);
    } catch {
      setError("Network error while loading records.");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    let active = true;
    fetch(endpoint, { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json()) as { data?: T[]; error?: string };
        if (!active) return;
        if (!res.ok) {
          setError(json.error ?? "Failed to load records.");
          return;
        }
        setItems(json.data ?? []);
      })
      .catch(() => {
        if (active) setError("Network error while loading records.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint]);

  const createItem = async (payload: Record<string, unknown>) => {
    if (pageSave) {
      const id = `draft:${Date.now()}:${Math.random().toString(36).slice(2)}`;
      const draftItem = { ...payload, id } as T;
      const actionKey = `${endpoint}:create:${id}`;
      draftIds.current.add(id);
      setItems((current) => [draftItem, ...current]);
      setError(null);
      setSuccess("New record is ready. Click Save to apply changes.");
      pageSave.registerSaveAction(actionKey, {
        save: async () => {
          const savedId = pageSave.resolveId(id);
          const alreadyCreated = savedId !== id;
          const res = await fetch(
            alreadyCreated
              ? `${endpoint}/${encodeURIComponent(savedId)}`
              : endpoint,
            {
            method: alreadyCreated ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resolveCategoryIds(payload)),
            },
          );
          const json = (await res.json()) as { data?: T; error?: string };
          if (!res.ok || !json.data) {
            throw new Error(json.error ?? "Failed to create record.");
          }
          if (!alreadyCreated) {
            pageSave.setResolvedId(id, json.data.id);
          }
          draftIds.current.delete(id);
          setItems((current) =>
            current.map((item) =>
              item.id === id || item.id === savedId ? json.data! : item,
            ),
          );
        },
      });
      return true;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { data?: T; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to create record.");
        return false;
      }
      setSuccess("Created successfully.");
      await refresh();
      return true;
    } catch {
      setError("Network error while creating record.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const updateItem = async (id: string, payload: Record<string, unknown>) => {
    if (pageSave) {
      const currentItem = items.find((item) => item.id === id);
      if (!currentItem) {
        setError("The record could not be found in the current list.");
        return false;
      }

      const updatedItem = { ...currentItem, ...payload } as T;
      setItems((current) =>
        current.map((item) => (item.id === id ? updatedItem : item)),
      );
      setError(null);
      setSuccess("Edit is ready. Click Save to apply changes.");

      if (draftIds.current.has(id)) {
        const createKey = `${endpoint}:create:${id}`;
        const createPayload: Record<string, unknown> = { ...updatedItem };
        delete createPayload.id;
        pageSave.registerSaveAction(createKey, {
          save: async () => {
            const savedId = pageSave.resolveId(id);
            const alreadyCreated = savedId !== id;
            const res = await fetch(
              alreadyCreated
                ? `${endpoint}/${encodeURIComponent(savedId)}`
                : endpoint,
              {
                method: alreadyCreated ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(resolveCategoryIds(createPayload)),
              },
            );
            const json = (await res.json()) as { data?: T; error?: string };
            if (!res.ok || !json.data) {
              throw new Error(json.error ?? "Failed to create record.");
            }
            if (!alreadyCreated) {
              pageSave.setResolvedId(id, json.data.id);
            }
            draftIds.current.delete(id);
            setItems((current) =>
              current.map((item) =>
                item.id === id || item.id === savedId ? json.data! : item,
              ),
            );
          },
        });
      } else {
        pageSave.registerSaveAction(`${endpoint}:update:${id}`, {
          save: async () => {
            const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(resolveCategoryIds(payload)),
            });
            const json = (await res.json()) as { data?: T; error?: string };
            if (!res.ok || !json.data) {
              throw new Error(json.error ?? "Failed to update record.");
            }
            setItems((current) =>
              current.map((item) => (item.id === id ? json.data! : item)),
            );
          },
        });
      }
      return true;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { data?: T; error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to update record.");
        return false;
      }
      setSuccess("Updated successfully.");
      await refresh();
      return true;
    } catch {
      setError("Network error while updating record.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id: string) => {
    if (pageSave) {
      setError(null);
      setSuccess("Delete is ready. Click Save to apply changes.");
      setItems((current) => current.filter((item) => item.id !== id));

      if (draftIds.current.delete(id)) {
        pageSave.removeSaveAction(`${endpoint}:create:${id}`);
        pageSave.registerSaveAction(`${endpoint}:delete-draft:${id}`, {
          order: 90,
          save: async () => {
            const savedId = pageSave.resolveId(id);
            if (savedId === id) return;
            const res = await fetch(
              `${endpoint}/${encodeURIComponent(savedId)}`,
              { method: "DELETE" },
            );
            const json = (await res.json()) as { error?: string };
            if (!res.ok) {
              throw new Error(json.error ?? "Failed to delete record.");
            }
          },
        });
        return true;
      }

      pageSave.removeSaveAction(`${endpoint}:update:${id}`);
      pageSave.registerSaveAction(`${endpoint}:delete:${id}`, {
        save: async () => {
          const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
          const json = (await res.json()) as { error?: string };
          if (!res.ok) {
            throw new Error(json.error ?? "Failed to delete record.");
          }
        },
      });
      return true;
    }

    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to delete record.");
        return false;
      }
      setSuccess("Deleted successfully.");
      await refresh();
      return true;
    } catch {
      setError("Network error while deleting record.");
      return false;
    }
  };

  return {
    items,
    loading,
    saving,
    error,
    success,
    setError,
    setSuccess,
    refresh,
    createItem,
    updateItem,
    deleteItem,
  };
}

export function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function splitComma(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
