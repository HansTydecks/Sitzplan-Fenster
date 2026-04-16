<script lang="ts">
  import { appData, selectedClassId, updateAppData, selectClass } from "../stores/appStore";
  import { newClass } from "../types";

  let newClassName = $state("");
  let showInput = $state(false);
  let editingId = $state<string | null>(null);
  let editingName = $state("");

  function addClass() {
    const name = newClassName.trim();
    if (!name) return;
    const cls = newClass(name);
    updateAppData((data) => {
      data.classes.push(cls);
    });
    selectClass(cls.id);
    newClassName = "";
    showInput = false;
  }

  function startEdit(id: string, name: string) {
    editingId = id;
    editingName = name;
  }

  function saveEdit() {
    if (!editingId) return;
    const name = editingName.trim();
    if (!name) return;
    updateAppData((data) => {
      const cls = data.classes.find((c) => c.id === editingId);
      if (cls) {
        cls.name = name;
        const match = name.match(/^(\d+)/);
        cls.grade = match ? parseInt(match[1], 10) : null;
      }
    });
    editingId = null;
  }

  function deleteClass(id: string) {
    updateAppData((data) => {
      data.classes = data.classes.filter((c) => c.id !== id);
    });
    if ($selectedClassId === id) {
      selectedClassId.set(null);
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Enter") addClass();
    if (e.key === "Escape") showInput = false;
  }

  function handleEditKeydown(e: KeyboardEvent) {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") editingId = null;
  }

  // Sort classes by name
  const sortedClasses = $derived(
    [...$appData.classes].sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }))
  );
</script>

<div class="class-list">
  <div class="list-scroll">
    {#each sortedClasses as cls (cls.id)}
      <div
        class="class-item"
        class:active={$selectedClassId === cls.id}
        role="button"
        tabindex="0"
        onclick={() => selectClass(cls.id)}
        onkeydown={(e) => e.key === 'Enter' && selectClass(cls.id)}
      >
        {#if editingId === cls.id}
          <input
            class="edit-input"
            bind:value={editingName}
            onkeydown={handleEditKeydown}
            onblur={saveEdit}
          />
        {:else}
          <span class="class-name">{cls.name}</span>
          <span class="class-count">{cls.students.length}</span>
          <div class="class-actions">
            <button
              class="ghost small"
              title="Umbenennen"
              onclick={(e) => { e.stopPropagation(); startEdit(cls.id, cls.name); }}
            >✏️</button>
            <button
              class="ghost small"
              title="Löschen"
              onclick={(e) => { e.stopPropagation(); deleteClass(cls.id); }}
            >🗑️</button>
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <div class="add-section">
    {#if showInput}
      <div class="add-input-row">
        <input
          placeholder="z.B. 7-1"
          bind:value={newClassName}
          onkeydown={handleKeydown}
        />
        <button class="primary" onclick={addClass}>+</button>
      </div>
    {:else}
      <button class="primary add-btn" onclick={() => showInput = true}>
        + Neue Klasse
      </button>
    {/if}
  </div>
</div>

<style>
  .class-list {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }

  .list-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
  }

  .class-item {
    display: flex;
    align-items: center;
    padding: 8px 12px;
    border-radius: var(--radius);
    cursor: pointer;
    gap: 8px;
    transition: background 0.1s;
  }

  .class-item:hover {
    background: rgba(255,255,255,0.05);
  }

  .class-item.active {
    background: var(--accent);
    color: white;
  }

  .class-name {
    flex: 1;
    font-weight: 500;
  }

  .class-count {
    font-size: 12px;
    color: var(--text-muted);
    background: rgba(255,255,255,0.1);
    padding: 1px 6px;
    border-radius: 10px;
  }

  .class-item.active .class-count {
    background: rgba(255,255,255,0.2);
    color: white;
  }

  .class-actions {
    display: none;
    gap: 2px;
  }

  .class-item:hover .class-actions {
    display: flex;
  }

  .class-item.active .class-actions {
    display: flex;
  }

  .small {
    padding: 2px 4px;
    font-size: 12px;
  }

  .edit-input {
    flex: 1;
    padding: 2px 6px;
    font-size: 13px;
  }

  .add-section {
    padding: 8px;
    border-top: 1px solid var(--border);
  }

  .add-btn {
    width: 100%;
  }

  .add-input-row {
    display: flex;
    gap: 4px;
  }

  .add-input-row input {
    flex: 1;
  }
</style>
