<script lang="ts">
  import "./app.css";
  import { onMount } from "svelte";
  import { loadAppData, appData, selectedClassId } from "./lib/stores/appStore";
  import ClassList from "./lib/components/ClassList.svelte";
  import ClassContent from "./lib/components/ClassContent.svelte";
  import Settings from "./lib/components/Settings.svelte";
  import YearRollover from "./lib/components/YearRollover.svelte";

  let showSettings = $state(false);
  let showYearRollover = $state(false);

  onMount(() => {
    loadAppData();
  });

  const selectedClass = $derived(
    $appData.classes.find((c) => c.id === $selectedClassId)
  );
</script>

<div class="app-layout no-print">
  <aside class="sidebar">
    <div class="sidebar-header">
      <h1>Sitzplan</h1>
      <div class="sidebar-actions">
        <button class="ghost" title="Schuljahr erhöhen" onclick={() => showYearRollover = true}>
          📅
        </button>
        <button class="ghost" title="Einstellungen" onclick={() => showSettings = true}>
          ⚙️
        </button>
      </div>
    </div>
    <ClassList />
  </aside>

  <main class="content">
    {#if selectedClass}
      <ClassContent cls={selectedClass} />
    {:else}
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h2>Willkommen</h2>
        <p>Wähle eine Klasse aus der Seitenleiste oder erstelle eine neue.</p>
      </div>
    {/if}
  </main>
</div>

{#if showSettings}
  <Settings onClose={() => showSettings = false} />
{/if}

{#if showYearRollover}
  <YearRollover onClose={() => showYearRollover = false} />
{/if}

<style>
  .app-layout {
    display: flex;
    height: 100vh;
    width: 100vw;
  }

  .sidebar {
    width: var(--sidebar-width);
    min-width: var(--sidebar-width);
    background: var(--bg-light);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    border-bottom: 1px solid var(--border);
  }

  .sidebar-header h1 {
    font-size: 18px;
    font-weight: 600;
  }

  .sidebar-actions {
    display: flex;
    gap: 4px;
  }

  .content {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--text-muted);
    gap: 8px;
  }

  .empty-icon {
    font-size: 48px;
    margin-bottom: 8px;
  }

  .empty-state h2 {
    font-size: 20px;
    font-weight: 500;
  }
</style>
