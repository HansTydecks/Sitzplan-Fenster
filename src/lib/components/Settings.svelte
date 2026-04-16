<script lang="ts">
  import { appData, updateAppData } from "../stores/appStore";
  import { register, unregister, isRegistered } from "@tauri-apps/plugin-global-shortcut";
  import { enable, disable, isEnabled } from "@tauri-apps/plugin-autostart";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { onMount } from "svelte";

  let { onClose }: { onClose: () => void } = $props();

  let hotkey = $state($appData.settings.hotkey);
  let capturingKey = $state(false);
  let autostartEnabled = $state(false);
  let statusMessage = $state("");

  onMount(async () => {
    try {
      autostartEnabled = await isEnabled();
    } catch { /* plugin may not initialize in dev */ }
  });

  async function saveHotkey() {
    try {
      // Unregister old hotkey
      const oldKey = $appData.settings.hotkey;
      try {
        if (await isRegistered(oldKey)) {
          await unregister(oldKey);
        }
      } catch { /* ignore */ }

      // Register new
      await register(hotkey, async () => {
        const win = getCurrentWindow();
        await win.unminimize();
        await win.show();
        await win.setFocus();
      });

      updateAppData((data) => {
        data.settings.hotkey = hotkey;
      });
      statusMessage = "Hotkey gespeichert ✓";
      setTimeout(() => statusMessage = "", 2000);
    } catch (e) {
      statusMessage = `Fehler: ${e}`;
    }
  }

  function handleKeyCapture(e: KeyboardEvent) {
    if (!capturingKey) return;
    e.preventDefault();

    const parts: string[] = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.shiftKey) parts.push("Shift");
    if (e.altKey) parts.push("Alt");
    if (e.metaKey) parts.push("Super");

    const key = e.key;
    if (!["Control", "Shift", "Alt", "Meta"].includes(key)) {
      parts.push(key.length === 1 ? key.toUpperCase() : key);
      hotkey = parts.join("+");
      capturingKey = false;
    }
  }

  async function toggleAutostart() {
    try {
      if (autostartEnabled) {
        await disable();
        autostartEnabled = false;
      } else {
        await enable();
        autostartEnabled = true;
      }
    } catch (e) {
      statusMessage = `Autostart Fehler: ${e}`;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && !capturingKey) onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="overlay" onclick={onClose} role="dialog">
  <div class="modal" onclick={(e) => e.stopPropagation()} role="document" onkeydown={handleKeyCapture}>
    <button class="close-btn" onclick={onClose}>✕</button>

    <h2>⚙️ Einstellungen</h2>

    <div class="section">
      <h3>Globaler Hotkey</h3>
      <p class="hint">Tastenkombination, die das Fenster von überall in den Vordergrund holt</p>
      <div class="hotkey-row">
        <div class="hotkey-display" class:capturing={capturingKey}>
          {capturingKey ? 'Drücke eine Tastenkombination...' : hotkey}
        </div>
        <button class="ghost" onclick={() => capturingKey = !capturingKey}>
          {capturingKey ? 'Abbrechen' : 'Ändern'}
        </button>
        <button class="primary" onclick={saveHotkey}>Speichern</button>
      </div>
    </div>

    <div class="section">
      <h3>Autostart</h3>
      <label class="checkbox-label">
        <input type="checkbox" checked={autostartEnabled} onchange={toggleAutostart} />
        App beim Windows-Start automatisch starten
      </label>
    </div>

    {#if statusMessage}
      <div class="status">{statusMessage}</div>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: var(--bg-light);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 28px;
    min-width: 420px;
    max-width: 520px;
    position: relative;
  }

  .close-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    background: transparent;
    color: var(--text-muted);
    font-size: 18px;
    padding: 4px 8px;
  }

  h2 {
    margin-bottom: 20px;
  }

  .section {
    margin-bottom: 24px;
  }

  .section h3 {
    font-size: 14px;
    margin-bottom: 6px;
  }

  .hint {
    color: var(--text-muted);
    font-size: 12px;
    margin-bottom: 10px;
  }

  .hotkey-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .hotkey-display {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 8px 16px;
    font-family: monospace;
    font-size: 14px;
    flex: 1;
  }

  .hotkey-display.capturing {
    border-color: var(--accent);
    color: var(--accent);
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
  }

  .status {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 8px 12px;
    font-size: 13px;
    color: var(--success);
  }
</style>
