<script lang="ts">
  import type { Class } from "../types";
  import { currentView, editMode } from "../stores/appStore";
  import ClassEditor from "./ClassEditor.svelte";
  import SeatingGrid from "./SeatingGrid.svelte";
  import StudentList from "./StudentList.svelte";
  import RandomPicker from "./RandomPicker.svelte";
  import GroupFormer from "./GroupFormer.svelte";

  let { cls }: { cls: Class } = $props();

  let showEditor = $state(false);
  let showPicker = $state(false);
  let showGroups = $state(false);
  let activePlanIndex = $state(0);

  const isEdit = $derived($editMode);

  // Reset when class changes
  $effect(() => {
    cls; // track
    showEditor = false;
    showPicker = false;
    showGroups = false;
    activePlanIndex = 0;
  });

  const activePlan = $derived(cls.seating_plans[activePlanIndex] ?? cls.seating_plans[0]);
</script>

<div class="class-content">
  <header class="content-header">
    <div class="header-left">
      <h2>{cls.name}</h2>
      <span class="student-count">{cls.students.length} Schüler</span>
    </div>
    <div class="header-actions">
      <button
        class="mode-toggle"
        class:edit-active={isEdit}
        onclick={() => editMode.update(v => !v)}
        title={isEdit ? 'In Alltagsmodus wechseln' : 'In Bearbeitungsmodus wechseln'}
      >
        {isEdit ? '✏️ Bearbeiten' : '📋 Alltag'}
      </button>
      <span class="divider"></span>
      <button class="ghost" class:active={$currentView === 'grid'} onclick={() => currentView.set('grid')}>
        ⊞ Raster
      </button>
      <button class="ghost" class:active={$currentView === 'list'} onclick={() => currentView.set('list')}>
        ☰ Liste
      </button>
      <span class="divider"></span>
      <button class="ghost" onclick={() => showPicker = true} title="Zufällig aufrufen">
        🎲 Aufrufen
      </button>
      <button class="ghost" onclick={() => showGroups = true} title="Gruppen bilden">
        👥 Gruppen
      </button>
      <button class="ghost" onclick={() => window.print()} title="Drucken">
        🖨️ Drucken
      </button>
      {#if isEdit}
        <span class="divider"></span>
        <button class="primary" onclick={() => showEditor = !showEditor}>
          {showEditor ? '✕ Schließen' : '⚙️ Klasse'}
        </button>
      {/if}
    </div>
  </header>

  {#if cls.seating_plans.length > 1}
    <div class="plan-tabs">
      {#each cls.seating_plans as plan, i (plan.id)}
        <button
          class="tab"
          class:active={i === activePlanIndex}
          onclick={() => activePlanIndex = i}
        >
          {plan.name}
        </button>
      {/each}
    </div>
  {/if}

  <div class="content-body">
    {#if showEditor && isEdit}
      <ClassEditor {cls} />
    {:else if $currentView === 'grid' && activePlan}
      <SeatingGrid {cls} plan={activePlan} />
    {:else}
      <StudentList {cls} />
    {/if}
  </div>
</div>

{#if showPicker}
  <RandomPicker students={cls.students} onClose={() => showPicker = false} />
{/if}

{#if showGroups}
  <GroupFormer students={cls.students} onClose={() => showGroups = false} />
{/if}

<!-- Print view (hidden, shown only when printing) -->
<div class="print-only">
  {#if activePlan}
    <h2>{cls.name} — {activePlan.name}</h2>
    <table class="print-grid">
      {#each Array(activePlan.rows) as _, r}
        <tr>
          {#each Array(activePlan.columns) as _, c}
            {@const key = `${r}-${c}`}
            {@const studentId = activePlan.seats[key]}
            {@const student = studentId && studentId !== '__blocked__' ? cls.students.find(s => s.id === studentId) : null}
            <td class:blocked={studentId === '__blocked__'}>
              {student?.name ?? ''}
            </td>
          {/each}
        </tr>
      {/each}
    </table>
  {/if}
</div>

<style>
  .class-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .content-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 20px;
    border-bottom: 1px solid var(--border);
    flex-wrap: wrap;
    gap: 8px;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-left h2 {
    font-size: 20px;
    font-weight: 600;
  }

  .student-count {
    color: var(--text-muted);
    font-size: 13px;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .header-actions .ghost.active {
    background: rgba(255,255,255,0.15);
  }

  .divider {
    width: 1px;
    height: 20px;
    background: var(--border);
    margin: 0 4px;
  }

  .plan-tabs {
    display: flex;
    gap: 2px;
    padding: 8px 20px 0;
    border-bottom: 1px solid var(--border);
  }

  .tab {
    padding: 6px 16px;
    background: transparent;
    color: var(--text-muted);
    border-radius: var(--radius) var(--radius) 0 0;
    border-bottom: 2px solid transparent;
  }

  .tab.active {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }

  .content-body {
    flex: 1;
    overflow: auto;
    padding: 16px 20px;
  }

  /* Print styles */
  :global(.print-only) .print-grid {
    width: 100%;
    border-collapse: collapse;
    margin-top: 16px;
  }

  :global(.print-only) .print-grid td {
    border: 1px solid #ccc;
    padding: 8px 12px;
    text-align: center;
    min-width: 80px;
    height: 40px;
  }

  :global(.print-only) .print-grid td.blocked {
    background: #eee;
  }

  .mode-toggle {
    padding: 6px 14px;
    border-radius: var(--radius);
    font-size: 13px;
    font-weight: 500;
    background: rgba(46, 204, 113, 0.2);
    color: var(--success);
    border: 1px solid var(--success);
    transition: all 0.15s;
  }

  .mode-toggle:hover {
    background: rgba(46, 204, 113, 0.3);
  }

  .mode-toggle.edit-active {
    background: rgba(231, 76, 60, 0.2);
    color: var(--danger);
    border-color: var(--danger);
  }

  .mode-toggle.edit-active:hover {
    background: rgba(231, 76, 60, 0.3);
  }
</style>
