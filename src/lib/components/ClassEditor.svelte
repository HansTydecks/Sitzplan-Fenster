<script lang="ts">
  import type { Class } from "../types";
  import { newStudent, newSeatingPlan, parseGrade } from "../types";
  import { updateAppData } from "../stores/appStore";

  let { cls }: { cls: Class } = $props();

  let bulkNames = $state("");
  let editingStudentId = $state<string | null>(null);
  let editName = $state("");
  let editNotes = $state("");
  let newPlanName = $state("");

  // Populate bulk names from existing students
  $effect(() => {
    bulkNames = cls.students.map((s) => s.name).join("\n");
  });

  function saveBulkStudents() {
    const names = bulkNames
      .split("\n")
      .map((n) => n.trim())
      .filter((n) => n.length > 0);

    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;

      // Keep existing students that still have a name in the list
      const existing = new Map(c.students.map((s) => [s.name, s]));
      const newStudents = names.map((name) => {
        return existing.get(name) ?? newStudent(name);
      });
      c.students = newStudents;
    });
  }

  function startEditStudent(id: string) {
    const student = cls.students.find((s) => s.id === id);
    if (!student) return;
    editingStudentId = id;
    editName = student.name;
    editNotes = student.notes;
  }

  function saveStudentEdit() {
    if (!editingStudentId) return;
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      const student = c.students.find((s) => s.id === editingStudentId);
      if (!student) return;
      student.name = editName.trim();
      student.notes = editNotes.trim();
    });
    editingStudentId = null;
  }

  function addSeatingPlan() {
    const name = newPlanName.trim() || `Plan ${cls.seating_plans.length + 1}`;
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      c.seating_plans.push(newSeatingPlan(name));
    });
    newPlanName = "";
  }

  function deleteSeatingPlan(planId: string) {
    if (cls.seating_plans.length <= 1) return;
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      c.seating_plans = c.seating_plans.filter((p) => p.id !== planId);
    });
  }
</script>

<div class="editor">
  <div class="editor-section">
    <h3>Schülerliste</h3>
    <p class="hint">Ein Name pro Zeile. Bestehende Schüler mit gleichem Namen behalten ihre Daten.</p>
    <textarea
      class="bulk-textarea"
      bind:value={bulkNames}
      rows="12"
      placeholder="Max Mustermann&#10;Erika Musterfrau&#10;..."
    ></textarea>
    <button class="primary" onclick={saveBulkStudents}>Schülerliste speichern</button>
  </div>

  <div class="editor-section">
    <h3>Schüler-Details</h3>
    <div class="student-detail-list">
      {#each cls.students as student (student.id)}
        {#if editingStudentId === student.id}
          <div class="student-detail editing">
            <input bind:value={editName} placeholder="Name" />
            <textarea bind:value={editNotes} placeholder="Notizen (z.B. Linkshänder, braucht Brille...)" rows="2"></textarea>
            <div class="edit-actions">
              <button class="primary" onclick={saveStudentEdit}>Speichern</button>
              <button class="ghost" onclick={() => editingStudentId = null}>Abbrechen</button>
            </div>
          </div>
        {:else}
          <div class="student-detail" onclick={() => startEditStudent(student.id)} role="button" tabindex="0" onkeydown={(e) => e.key === 'Enter' && startEditStudent(student.id)}>
            <span class="student-name">{student.name}</span>
            {#if student.notes}
              <span class="student-notes">{student.notes}</span>
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </div>

  <div class="editor-section">
    <h3>Sitzpläne</h3>
    {#each cls.seating_plans as plan (plan.id)}
      <div class="plan-row">
        <span>{plan.name}</span>
        <span class="plan-size">{plan.rows}×{plan.columns}</span>
        {#if cls.seating_plans.length > 1}
          <button class="ghost small" onclick={() => deleteSeatingPlan(plan.id)}>🗑️</button>
        {/if}
      </div>
    {/each}
    <div class="add-plan-row">
      <input placeholder="Planname" bind:value={newPlanName} />
      <button class="primary" onclick={addSeatingPlan}>+ Sitzplan</button>
    </div>
  </div>
</div>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 600px;
  }

  .editor-section h3 {
    margin-bottom: 8px;
    font-size: 15px;
  }

  .hint {
    color: var(--text-muted);
    font-size: 12px;
    margin-bottom: 8px;
  }

  .bulk-textarea {
    width: 100%;
    resize: vertical;
    margin-bottom: 8px;
    font-size: 13px;
    line-height: 1.6;
  }

  .student-detail-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .student-detail {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: var(--radius);
    cursor: pointer;
  }

  .student-detail:hover {
    background: rgba(255,255,255,0.05);
  }

  .student-detail.editing {
    flex-direction: column;
    align-items: stretch;
    background: var(--bg-card);
    padding: 12px;
    gap: 8px;
    cursor: default;
  }

  .student-name {
    font-weight: 500;
  }

  .student-notes {
    color: var(--text-muted);
    font-size: 12px;
  }

  .edit-actions {
    display: flex;
    gap: 8px;
  }

  .plan-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: var(--radius);
  }

  .plan-row:hover {
    background: rgba(255,255,255,0.05);
  }

  .plan-size {
    color: var(--text-muted);
    font-size: 12px;
  }

  .add-plan-row {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }

  .add-plan-row input {
    flex: 1;
  }

  .small {
    padding: 2px 4px;
    font-size: 12px;
  }
</style>
