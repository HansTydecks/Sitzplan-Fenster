<script lang="ts">
  import { appData, updateAppData } from "../stores/appStore";
  import { generatePreview, incrementClassName } from "../utils/yearIncrement";
  import { parseGrade } from "../types";

  let { onClose }: { onClose: () => void } = $props();

  const preview = $derived(generatePreview($appData.classes));

  let excluded = $state(new Set<string>());

  function toggleExclude(classId: string) {
    excluded = new Set(excluded);
    if (excluded.has(classId)) {
      excluded.delete(classId);
    } else {
      excluded.add(classId);
    }
  }

  function applyIncrement() {
    updateAppData((data) => {
      for (const cls of data.classes) {
        if (excluded.has(cls.id)) continue;
        cls.name = incrementClassName(cls.name);
        cls.grade = parseGrade(cls.name);
      }
    });
    onClose();
  }

  function removeExcluded() {
    updateAppData((data) => {
      data.classes = data.classes.filter((c) => !excluded.has(c.id));
    });
    excluded = new Set();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="overlay" onclick={onClose} role="dialog">
  <div class="modal" onclick={(e) => e.stopPropagation()} role="document">
    <button class="close-btn" onclick={onClose}>✕</button>

    <h2>📅 Schuljahr erhöhen</h2>
    <p class="subtitle">Klassennamen um eine Stufe erhöhen (z.B. 7-1 → 8-1)</p>

    {#if preview.length === 0}
      <p class="empty">Keine Klassen vorhanden.</p>
    {:else}
      <table>
        <thead>
          <tr>
            <th class="check-col"></th>
            <th>Jetzt</th>
            <th>→</th>
            <th>Danach</th>
          </tr>
        </thead>
        <tbody>
          {#each preview as item (item.classId)}
            <tr class:excluded={excluded.has(item.classId)}>
              <td class="check-col">
                <input
                  type="checkbox"
                  checked={!excluded.has(item.classId)}
                  onchange={() => toggleExclude(item.classId)}
                />
              </td>
              <td>{item.oldName}</td>
              <td class="arrow">→</td>
              <td class="new-name">
                {#if excluded.has(item.classId)}
                  <span class="skip">wird übersprungen</span>
                {:else}
                  {item.newName}
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>

      <div class="actions">
        {#if excluded.size > 0}
          <button class="danger" onclick={removeExcluded}>
            🗑️ {excluded.size} ausgewählte Klasse(n) löschen
          </button>
        {/if}
        <button class="primary" onclick={applyIncrement}>
          ✓ Schuljahr erhöhen
        </button>
      </div>

      <p class="tip">💡 Tipp: Abschlussklassen abwählen und dann löschen, bevor du das Schuljahr hochsetzt.</p>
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
    min-width: 400px;
    max-width: 550px;
    max-height: 80vh;
    overflow-y: auto;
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
    margin-bottom: 4px;
  }

  .subtitle {
    color: var(--text-muted);
    font-size: 13px;
    margin-bottom: 16px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 16px;
  }

  th, td {
    padding: 8px;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }

  th {
    color: var(--text-muted);
    font-size: 12px;
    font-weight: 600;
  }

  .check-col {
    width: 32px;
  }

  .arrow {
    color: var(--text-muted);
    width: 30px;
    text-align: center;
  }

  .new-name {
    font-weight: 600;
    color: var(--accent);
  }

  .excluded td {
    opacity: 0.4;
  }

  .skip {
    font-weight: normal;
    font-style: italic;
    color: var(--text-muted);
  }

  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-bottom: 12px;
  }

  .tip {
    color: var(--text-muted);
    font-size: 12px;
    margin-top: 8px;
  }

  .empty {
    color: var(--text-muted);
    text-align: center;
    padding: 20px;
  }
</style>
