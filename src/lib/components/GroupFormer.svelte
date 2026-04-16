<script lang="ts">
  import type { Student } from "../types";
  import { formRandomGroups, formConstrainedGroups } from "../utils/grouping";

  let { students, onClose }: { students: Student[]; onClose: () => void } = $props();

  let mode = $state<"count" | "size">("count");
  let groupCount = $state(4);
  let groupSize = $state(4);
  let useConstraints = $state(true);
  let groups = $state<Student[][] | null>(null);
  let animating = $state(false);
  let animationStep = $state(0);

  const effectiveGroupCount = $derived(
    mode === "count" ? groupCount : Math.ceil(students.length / Math.max(1, groupSize))
  );

  function generate() {
    const count = effectiveGroupCount;
    if (count < 1 || students.length === 0) return;

    const hasConstraints = students.some(
      (s) => s.constraints.must_be_with.length > 0 || s.constraints.must_separate_from.length > 0
    );

    const result = (useConstraints && hasConstraints)
      ? formConstrainedGroups(students, count)
      : formRandomGroups(students, count);

    // Animate the reveal
    groups = result.groups;
    animating = true;
    animationStep = 0;

    const totalStudents = result.groups.reduce((sum, g) => sum + g.length, 0);
    let step = 0;
    const interval = setInterval(() => {
      step++;
      animationStep = step;
      if (step >= totalStudents) {
        clearInterval(interval);
        animating = false;
      }
    }, 80);
  }

  function getVisibleCount(groupIndex: number): number {
    if (!animating && groups) return groups[groupIndex].length;
    let remaining = animationStep;
    for (let g = 0; g < groupIndex; g++) {
      remaining -= (groups?.[g]?.length ?? 0);
    }
    return Math.max(0, Math.min(remaining, groups?.[groupIndex]?.length ?? 0));
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="overlay" onclick={onClose} role="dialog">
  <div class="modal" onclick={(e) => e.stopPropagation()} role="document">
    <button class="close-btn" onclick={onClose}>✕</button>

    <h2>👥 Gruppen bilden</h2>
    <p class="subtitle">{students.length} Schüler</p>

    <div class="config">
      <div class="mode-toggle">
        <button class:active={mode === 'count'} onclick={() => mode = 'count'}>
          Nach Anzahl
        </button>
        <button class:active={mode === 'size'} onclick={() => mode = 'size'}>
          Nach Größe
        </button>
      </div>

      {#if mode === 'count'}
        <label>
          Anzahl Gruppen:
          <input type="number" bind:value={groupCount} min="1" max={students.length} />
        </label>
        <span class="info">≈ {Math.ceil(students.length / Math.max(1, groupCount))} Schüler/Gruppe</span>
      {:else}
        <label>
          Schüler pro Gruppe:
          <input type="number" bind:value={groupSize} min="1" max={students.length} />
        </label>
        <span class="info">= {effectiveGroupCount} Gruppen</span>
      {/if}

      <label class="checkbox-label">
        <input type="checkbox" bind:checked={useConstraints} />
        Verbindungen/Trennungen beachten
      </label>

      <button class="primary" onclick={generate} disabled={animating || students.length === 0}>
        {groups ? '🔄 Neu mischen' : '🎲 Gruppen bilden'}
      </button>
    </div>

    {#if groups}
      <div class="groups-grid">
        {#each groups as group, gi}
          <div class="group-card">
            <h4>Gruppe {gi + 1}</h4>
            <ul>
              {#each group.slice(0, getVisibleCount(gi)) as student (student.id)}
                <li>{student.name}</li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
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
    max-width: 700px;
    max-height: 85vh;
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

  .config {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
  }

  .mode-toggle {
    display: flex;
    gap: 4px;
    background: var(--bg);
    border-radius: var(--radius);
    padding: 3px;
  }

  .mode-toggle button {
    flex: 1;
    padding: 6px 12px;
    background: transparent;
    color: var(--text-muted);
    font-size: 13px;
  }

  .mode-toggle button.active {
    background: var(--accent);
    color: white;
  }

  label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }

  label input[type="number"] {
    width: 60px;
    text-align: center;
  }

  .info {
    color: var(--text-muted);
    font-size: 12px;
  }

  .checkbox-label {
    font-size: 13px;
    cursor: pointer;
  }

  .groups-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px;
  }

  .group-card {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 12px;
  }

  .group-card h4 {
    font-size: 13px;
    color: var(--accent);
    margin-bottom: 8px;
  }

  .group-card ul {
    list-style: none;
    padding: 0;
  }

  .group-card li {
    padding: 3px 0;
    font-size: 13px;
    border-bottom: 1px solid var(--border);
  }

  .group-card li:last-child {
    border-bottom: none;
  }
</style>
