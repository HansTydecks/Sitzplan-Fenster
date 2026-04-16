import { writable, get } from "svelte/store";
import { invoke } from "@tauri-apps/api/core";
import type { AppData, Class } from "../types";

const defaultData: AppData = {
  settings: { hotkey: "Ctrl+Shift+S", last_opened_class_id: null },
  classes: [],
};

export const appData = writable<AppData>(defaultData);
export const selectedClassId = writable<string | null>(null);
export const currentView = writable<"grid" | "list">("grid");
export const editMode = writable<boolean>(false);

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

export async function loadAppData() {
  try {
    const data: AppData = await invoke("load_data");
    appData.set(data);
    if (data.settings.last_opened_class_id) {
      selectedClassId.set(data.settings.last_opened_class_id);
    }
  } catch (e) {
    console.error("Failed to load data:", e);
  }
}

export async function saveAppData() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    try {
      const data = get(appData);
      await invoke("save_data", { appData: data });
    } catch (e) {
      console.error("Failed to save data:", e);
    }
  }, 300);
}

export function updateAppData(fn: (data: AppData) => void) {
  appData.update((data) => {
    fn(data);
    return structuredClone(data);
  });
  saveAppData();
}

export function getSelectedClass(): Class | undefined {
  const data = get(appData);
  const id = get(selectedClassId);
  return data.classes.find((c) => c.id === id);
}

export function selectClass(id: string) {
  selectedClassId.set(id);
  updateAppData((data) => {
    data.settings.last_opened_class_id = id;
  });
}
