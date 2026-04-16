<script lang="ts">
  import type { Student, Class, DailyNote } from "../types";
  import { NOTE_CATEGORIES, newDailyNote, newId } from "../types";
  import { updateAppData, appData } from "../stores/appStore";

  let { student: initialStudent, cls, onClose }: { student: Student; cls: Class; onClose: () => void } = $props();

  // Live-derived student from store so notes update in real time
  const liveStudent = $derived.by(() => {
    const c = $appData.classes.find((x) => x.id === cls.id);
    if (!c) return initialStudent;
    return c.students.find((x) => x.id === initialStudent.id) ?? initialStudent;
  });

  const today = new Date().toISOString().slice(0, 10);
  let customText = $state("");

  // Notes for today
  const todayNotes = $derived(
    (liveStudent.daily_notes ?? []).filter((n) => n.date === today)
  );

  // Summary: count per category across all time
  const categoryCounts = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const n of liveStudent.daily_notes ?? []) {
      counts.set(n.category, (counts.get(n.category) ?? 0) + 1);
    }
    return counts;
  });

  // Notes for previous days (grouped by date, sorted newest first)
  const pastNotes = $derived.by(() => {
    const past = (liveStudent.daily_notes ?? []).filter((n) => n.date !== today);
    const grouped = new Map<string, DailyNote[]>();
    for (const n of past) {
      const arr = grouped.get(n.date) ?? [];
      arr.push(n);
      grouped.set(n.date, arr);
    }
    return [...grouped.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  });

  function hasTodayNote(category: string): boolean {
    return todayNotes.some((n) => n.category === category);
  }

  function toggleCategory(category: string, label: string) {
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      const s = c.students.find((x) => x.id === initialStudent.id);
      if (!s) return;
      if (!s.daily_notes) s.daily_notes = [];

      const existingIdx = s.daily_notes.findIndex(
        (n) => n.date === today && n.category === category
      );
      if (existingIdx >= 0) {
        s.daily_notes.splice(existingIdx, 1);
      } else {
        s.daily_notes.push(newDailyNote(category, label));
      }
    });
  }

  function addCustomNote() {
    if (!customText.trim()) return;
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      const s = c.students.find((x) => x.id === initialStudent.id);
      if (!s) return;
      if (!s.daily_notes) s.daily_notes = [];
      s.daily_notes.push({
        id: newId(),
        date: today,
        category: "custom",
        label: customText.trim(),
        checked: true,
        text: "",
      });
    });
    customText = "";
  }

  function removeNote(noteId: string) {
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      const s = c.students.find((x) => x.id === initialStudent.id);
      if (!s) return;
      s.daily_notes = (s.daily_notes ?? []).filter((n) => n.id !== noteId);
    });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
  }

  function formatDate(iso: string): string {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="overlay" onclick={onClose} role="dialog" tabindex="-1">
  <div class="modal notes-modal" onclick={(e) => e.stopPropagation()} role="document">
    <button class="close-btn" onclick={onClose}>✕</button>

    <h3>📝 {liveStudent.name}</h3>
    <p class="date-label">Heute: {formatDate(today)}</p>

    <!-- Checkboxes for today -->
    <div class="category-list">
      {#each NOTE_CATEGORIES as cat}
        <label class="checkbox-row">
          <input
            type="checkbox"
            checked={hasTodayNote(cat.key)}
            onchange={() => toggleCategory(cat.key, cat.label)}
          />
          <span class="cat-label">{cat.label}</span>
          {#if (categoryCounts.get(cat.key) ?? 0) > 0}
            <span class="cat-count">{categoryCounts.get(cat.key)}×</span>
          {/if}
        </label>
      {/each}
    </div>

    <!-- Custom note input -->
    <div class="custom-note-row">
      <input
        type="text"
        placeholder="Eigene Notiz hinzufügen..."
        bind:value={customText}
        onkeydown={(e) => { if (e.key === "Enter") addCustomNote(); }}
      />
      <button class="primary" onclick={addCustomNote}>+</button>
    </div>

    <!-- Today's custom notes -->
    {#if todayNotes.filter(n => n.category === "custom").length > 0}
      <div class="custom-today">
        {#each todayNotes.filter(n => n.category === "custom") as note (note.id)}
          <div class="note-item">
            <span class="note-label">💬 {note.label}</span>
            <button class="note-remove" onclick={() => removeNote(note.id)} title="Entfernen">×</button>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Summary table -->
    {#if (liveStudent.daily_notes ?? []).length > 0}
      <div class="summary">
        <h4>Übersicht (gesamt)</h4>
        <div class="summary-grid">
          {#each NOTE_CATEGORIES as cat}
            {#if (categoryCounts.get(cat.key) ?? 0) > 0}
              <div class="summary-row">
                <span>{cat.label}</span>
                <span class="summary-count">{categoryCounts.get(cat.key)}</span>
              </div>
            {/if}
          {/each}
          {#if (categoryCounts.get("custom") ?? 0) > 0}
            <div class="summary-row">
              <span>Eigene Notizen</span>
              <span class="summary-count">{categoryCounts.get("custom")}</span>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    <!-- History -->
    {#if pastNotes.length > 0}
      <details class="history">
        <summary>Verlauf ({pastNotes.length} Tage)</summary>
        {#each pastNotes as [date, notes]}
          <div class="past-day">
            <span class="past-date">{formatDate(date)}</span>
            <div class="past-items">
              {#each notes as note (note.id)}
                <span class="past-tag">
                  {note.label}
                  <button class="tag-remove" onclick={() => removeNote(note.id)}>×</button>
                </span>
              {/each}
            </div>
          </div>
        {/each}
      </details>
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
    z-index: 1000;
  }

  .notes-modal {
    background: var(--bg-light);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 24px;
    width: 460px;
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
    padding: 2px 6px;
  }
  .close-btn:hover {
    color: var(--danger);
  }

  h3 {
    font-size: 18px;
    margin-bottom: 4px;
  }

  .date-label {
    font-size: 12px;
    color: var(--text-muted);
    margin-bottom: 16px;
  }

  .category-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 16px;
  }

  .checkbox-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    background: var(--bg-card);
    border-radius: var(--radius);
    cursor: pointer;
    transition: background 0.1s;
    font-size: 13px;
  }

  .checkbox-row:hover {
    background: rgba(66, 133, 244, 0.15);
  }

  .checkbox-row input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: var(--accent);
    cursor: pointer;
    flex-shrink: 0;
  }

  .cat-label {
    flex: 1;
  }

  .cat-count {
    color: var(--text-muted);
    font-size: 12px;
    background: rgba(255,255,255,0.08);
    padding: 2px 8px;
    border-radius: 10px;
    font-weight: 500;
  }

  .custom-note-row {
    display: flex;
    gap: 8px;
    margin-bottom: 16px;
  }

  .custom-note-row input {
    flex: 1;
  }

  .custom-today {
    margin-bottom: 12px;
  }

  .note-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    background: var(--bg-card);
    border-radius: var(--radius);
    margin-bottom: 4px;
    font-size: 13px;
  }

  .note-remove, .tag-remove {
    background: transparent;
    color: var(--text-muted);
    font-size: 16px;
    padding: 0 4px;
    line-height: 1;
  }
  .note-remove:hover, .tag-remove:hover {
    color: var(--danger);
  }

  .summary {
    margin-top: 12px;
    margin-bottom: 12px;
  }

  .summary h4 {
    font-size: 13px;
    color: var(--text-muted);
    margin-bottom: 8px;
    border-bottom: 1px solid var(--border);
    padding-bottom: 4px;
  }

  .summary-grid {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 10px;
    font-size: 13px;
    background: var(--bg-card);
    border-radius: var(--radius);
  }

  .summary-count {
    font-weight: 600;
    color: var(--accent);
    min-width: 24px;
    text-align: center;
  }

  .history {
    margin-top: 12px;
  }

  .history > summary {
    font-size: 13px;
    color: var(--text-muted);
    cursor: pointer;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 8px;
  }

  .past-day {
    margin-bottom: 10px;
  }

  .past-date {
    font-size: 12px;
    color: var(--text-muted);
    display: block;
    margin-bottom: 4px;
  }

  .past-items {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .past-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: var(--bg-card);
    padding: 3px 8px;
    border-radius: 12px;
    font-size: 12px;
    color: var(--text-muted);
  }

  .tag-remove {
    font-size: 12px;
    padding: 0 2px;
  }
</style>
