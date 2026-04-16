<script lang="ts">
  import type { Class, SeatingPlan, Student } from "../types";
  import { updateAppData } from "../stores/appStore";
  import { editMode } from "../stores/appStore";
  import { shuffle } from "../utils/shuffle";
  import StudentNotes from "./StudentNotes.svelte";

  let { cls, plan }: { cls: Class; plan: SeatingPlan } = $props();

  let draggedStudentId = $state<string | null>(null);
  let dragSource = $state<string | null>(null);
  let selectedStudent = $state<Student | null>(null);

  const isEdit = $derived($editMode);

  // Students placed on seats
  const placedStudentIds = $derived.by(() => {
    const ids = new Set<string>();
    for (const val of Object.values(plan.seats)) {
      if (val && val !== "__blocked__") ids.add(val);
    }
    return ids;
  });

  // Students not yet placed
  const unplacedStudents = $derived(
    cls.students.filter((s) => !placedStudentIds.has(s.id))
  );

  const today = new Date().toISOString().slice(0, 10);

  function getStudentAt(row: number, col: number): Student | null {
    const key = `${row}-${col}`;
    const id = plan.seats[key];
    if (!id || id === "__blocked__") return null;
    return cls.students.find((s) => s.id === id) ?? null;
  }

  function isBlocked(row: number, col: number): boolean {
    return plan.seats[`${row}-${col}`] === "__blocked__";
  }

  function todayNoteCount(student: Student): number {
    return student.daily_notes?.filter((n) => n.date === today).length ?? 0;
  }

  function updatePlan(fn: (p: SeatingPlan) => void) {
    updateAppData((data) => {
      const c = data.classes.find((x) => x.id === cls.id);
      if (!c) return;
      const p = c.seating_plans.find((x) => x.id === plan.id);
      if (!p) return;
      fn(p);
    });
  }

  function setRows(rows: number) {
    updatePlan((p) => { p.rows = Math.max(1, Math.min(15, rows)); });
  }

  function setCols(cols: number) {
    updatePlan((p) => { p.columns = Math.max(1, Math.min(15, cols)); });
  }

  function toggleBlock(row: number, col: number) {
    const key = `${row}-${col}`;
    updatePlan((p) => {
      if (p.seats[key] === "__blocked__") {
        delete p.seats[key];
      } else {
        delete p.seats[key];
        p.seats[key] = "__blocked__";
      }
    });
  }

  const tafelPosition = $derived(plan.tafel_position ?? "top");

  function toggleTafelPosition() {
    updatePlan((p) => {
      p.tafel_position = (p.tafel_position ?? "top") === "top" ? "bottom" : "top";
    });
  }

  function handleDragStart(e: DragEvent, studentId: string, source: string) {
    if (!isEdit) { e.preventDefault(); return; }
    draggedStudentId = studentId;
    dragSource = source;
    if (e.dataTransfer) {
      e.dataTransfer.setData("text/plain", studentId);
      e.dataTransfer.effectAllowed = "move";
    }
  }

  function handleDrop(e: DragEvent, row: number, col: number) {
    e.preventDefault();
    e.stopPropagation();
    if (!isEdit || !draggedStudentId) return;
    const key = `${row}-${col}`;
    if (isBlocked(row, col)) return;

    updatePlan((p) => {
      if (dragSource && dragSource !== "pool") {
        const existingAtTarget = p.seats[key];
        p.seats[dragSource] = existingAtTarget ?? null;
        if (!existingAtTarget) delete p.seats[dragSource];
      }
      p.seats[key] = draggedStudentId!;
    });

    draggedStudentId = null;
    dragSource = null;
  }

  function handleDropToPool(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!isEdit || !draggedStudentId || dragSource === "pool") return;
    if (dragSource) {
      updatePlan((p) => {
        delete p.seats[dragSource!];
      });
    }
    draggedStudentId = null;
    dragSource = null;
  }

  function removeSeat(row: number, col: number) {
    const key = `${row}-${col}`;
    updatePlan((p) => {
      delete p.seats[key];
    });
  }

  function shuffleStudents() {
    const availableSeats: string[] = [];
    for (let r = 0; r < plan.rows; r++) {
      for (let c = 0; c < plan.columns; c++) {
        const key = `${r}-${c}`;
        if (plan.seats[key] !== "__blocked__") {
          availableSeats.push(key);
        }
      }
    }

    const shuffledStudents = shuffle([...cls.students]);
    updatePlan((p) => {
      for (const key of Object.keys(p.seats)) {
        if (p.seats[key] !== "__blocked__") {
          delete p.seats[key];
        }
      }
      for (let i = 0; i < Math.min(shuffledStudents.length, availableSeats.length); i++) {
        p.seats[availableSeats[i]] = shuffledStudents[i].id;
      }
    });
  }

  function handleDragOver(e: DragEvent) {
    if (!isEdit) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
  }

  function handleContextMenu(e: MouseEvent, row: number, col: number) {
    if (!isEdit) return;
    e.preventDefault();
    toggleBlock(row, col);
  }

  function handleSeatClick(student: Student | null) {
    if (isEdit || !student) return;
    selectedStudent = student;
  }
</script>

<div class="seating-container" class:daily-mode={!isEdit}>
  {#if isEdit}
    <div class="controls">
      <label>
        Reihen:
        <input type="number" value={plan.rows} min="1" max="15"
          onchange={(e) => setRows(parseInt((e.target as HTMLInputElement).value))} />
      </label>
      <label>
        Spalten:
        <input type="number" value={plan.columns} min="1" max="15"
          onchange={(e) => setCols(parseInt((e.target as HTMLInputElement).value))} />
      </label>
      <button class="primary" onclick={shuffleStudents}>🔀 Mischen</button>
      <button class="ghost" onclick={toggleTafelPosition} title="Tafel oben/unten wechseln">
        {tafelPosition === 'top' ? '⬇' : '⬆'} Tafel
      </button>
      <span class="hint">Rechtsklick = Platz blockieren</span>
    </div>
  {/if}

  <div class="grid-wrapper">
    {#if tafelPosition === 'top'}
      <div class="teacher-area">Tafel / Lehrerpult</div>
    {/if}

    <div class="grid" style="grid-template-columns: repeat({plan.columns}, 1fr); grid-template-rows: repeat({plan.rows}, 1fr);">
      {#each Array(plan.rows) as _, r}
        {#each Array(plan.columns) as _, c}
          {@const key = `${r}-${c}`}
          {@const student = getStudentAt(r, c)}
          {@const blocked = isBlocked(r, c)}
          {#if isEdit}
            <div
              class="seat"
              class:blocked
              class:occupied={!!student}
              class:empty={!student && !blocked}
              role="button"
              tabindex="0"
              draggable={!!student ? "true" : undefined}
              ondragstart={(e: DragEvent) => student && handleDragStart(e, student.id, key)}
              ondragover={handleDragOver}
              ondragenter={(e: DragEvent) => { e.preventDefault(); }}
              ondrop={(e: DragEvent) => handleDrop(e, r, c)}
              oncontextmenu={(e) => handleContextMenu(e, r, c)}
              title={student?.notes || (blocked ? 'Blockiert (Rechtsklick zum Freigeben)' : 'Leer (Schüler hierher ziehen)')}
            >
              {#if blocked}
                <span class="blocked-icon">✕</span>
              {:else if student}
                <span class="student-name">{student.name}</span>
                <button class="remove-btn" onclick={(e) => { e.stopPropagation(); removeSeat(r, c); }} title="Entfernen">×</button>
              {/if}
            </div>
          {:else}
            <!-- Daily mode seat -->
            <div
              class="seat daily-seat"
              class:blocked
              class:occupied={!!student}
              class:empty={!student && !blocked}
              class:has-notes={student ? todayNoteCount(student) > 0 : false}
              onclick={() => handleSeatClick(student)}
              role={student ? "button" : undefined}
              tabindex={student ? 0 : undefined}
            >
              {#if blocked}
                <span class="blocked-icon">✕</span>
              {:else if student}
                <span class="student-name">{student.name}</span>
                {#if todayNoteCount(student) > 0}
                  <span class="note-badge">{todayNoteCount(student)}</span>
                {/if}
              {/if}
            </div>
          {/if}
        {/each}
      {/each}
    </div>

    {#if tafelPosition === 'bottom'}
      <div class="teacher-area">Tafel / Lehrerpult</div>
    {/if}
  </div>

  {#if isEdit}
    <div
      class="pool"
      class:drag-over={draggedStudentId !== null && dragSource !== 'pool'}
      ondragover={handleDragOver}
      ondragenter={(e: DragEvent) => { e.preventDefault(); }}
      ondrop={(e: DragEvent) => handleDropToPool(e)}
      role="region"
    >
      <h4>Nicht platziert ({unplacedStudents.length})</h4>
      <div class="pool-students">
        {#each unplacedStudents as student (student.id)}
          <div
            class="pool-student"
            draggable="true"
            ondragstart={(e: DragEvent) => handleDragStart(e, student.id, "pool")}
            title={student.notes || student.name}
            role="option"
          >
            {student.name}
          </div>
        {/each}
        {#if unplacedStudents.length === 0}
          <span class="pool-empty">Alle Schüler platziert ✓</span>
        {/if}
      </div>
    </div>
  {/if}
</div>

{#if selectedStudent}
  <StudentNotes student={selectedStudent} {cls} onClose={() => selectedStudent = null} />
{/if}

<style>
  .seating-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }

  .controls label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }

  .controls input[type="number"] {
    width: 55px;
    text-align: center;
  }

  .hint {
    color: var(--text-muted);
    font-size: 12px;
  }

  .grid-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .teacher-area {
    background: var(--bg-card);
    padding: 8px 40px;
    border-radius: var(--radius);
    color: var(--text-muted);
    font-size: 13px;
    text-align: center;
  }

  .grid {
    display: grid;
    gap: 6px;
    width: 100%;
    max-width: 900px;
  }

  .seat {
    position: relative;
    aspect-ratio: 1.6;
    min-height: 50px;
    border: 2px dashed var(--border);
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    padding: 4px;
    transition: all 0.15s;
    user-select: none;
    font-size: 12px;
    text-align: center;
    overflow: hidden;
  }

  .seat.empty {
    border-style: dashed;
  }

  .seat.empty:hover {
    background: rgba(66, 133, 244, 0.1);
    border-color: var(--accent);
  }

  .seat.occupied {
    background: var(--bg-card);
    border: 2px solid var(--accent);
    cursor: grab;
  }

  .seat.occupied:active {
    cursor: grabbing;
  }

  .seat.blocked {
    background: rgba(255,255,255,0.03);
    border: 2px solid transparent;
    cursor: pointer;
  }

  .blocked-icon {
    color: var(--text-muted);
    font-size: 16px;
    opacity: 0.3;
  }

  .student-name {
    font-weight: 500;
    line-height: 1.2;
    word-break: break-word;
  }

  .student-note {
    position: absolute;
    top: 2px;
    right: 2px;
    font-size: 10px;
  }

  .remove-btn {
    position: absolute;
    top: 1px;
    left: 1px;
    padding: 0 4px;
    font-size: 14px;
    background: transparent;
    color: var(--text-muted);
    opacity: 0;
    transition: opacity 0.1s;
    border-radius: 2px;
  }

  .seat:hover .remove-btn {
    opacity: 1;
  }

  .remove-btn:hover {
    color: var(--danger);
    background: rgba(255,255,255,0.1);
  }

  .pool {
    background: var(--bg-light);
    border: 2px dashed var(--border);
    border-radius: var(--radius);
    padding: 12px;
    min-height: 60px;
    transition: border-color 0.15s;
  }

  .pool.drag-over {
    border-color: var(--accent);
    background: rgba(66, 133, 244, 0.05);
  }

  .pool h4 {
    font-size: 13px;
    margin-bottom: 8px;
    color: var(--text-muted);
  }

  .pool-students {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pool-student {
    background: var(--bg-card);
    padding: 4px 10px;
    border-radius: var(--radius);
    font-size: 13px;
    cursor: grab;
    border: 1px solid var(--border);
    transition: border-color 0.1s;
  }

  .pool-student:hover {
    border-color: var(--accent);
  }

  .pool-student:active {
    cursor: grabbing;
  }

  .pool-empty {
    color: var(--success);
    font-size: 13px;
  }

  /* Daily mode styles */
  .daily-mode .seat.occupied {
    cursor: pointer;
    border-color: var(--border);
  }

  .daily-mode .seat.occupied:hover {
    border-color: var(--accent);
    background: rgba(66, 133, 244, 0.15);
  }

  .daily-mode .seat.empty {
    border-color: transparent;
    background: transparent;
  }

  .daily-mode .seat.blocked {
    opacity: 0;
  }

  .daily-seat {
    position: relative;
  }

  .note-badge {
    position: absolute;
    top: 3px;
    right: 3px;
    background: var(--accent);
    color: white;
    border-radius: 50%;
    width: 18px;
    height: 18px;
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
  }

  .has-notes {
    border-color: var(--accent) !important;
    box-shadow: 0 0 6px rgba(66, 133, 244, 0.3);
  }
</style>
