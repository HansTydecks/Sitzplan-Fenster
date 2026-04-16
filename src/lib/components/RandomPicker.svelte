<script lang="ts">
  import type { Student } from "../types";

  let { students, onClose }: { students: Student[]; onClose: () => void } = $props();

  let phase = $state<"idle" | "spinning" | "done">("idle");
  let displayName = $state("");
  let pickedStudent = $state<Student | null>(null);
  let intervalId: ReturnType<typeof setInterval> | null = null;

  function startPick() {
    if (students.length === 0) return;
    phase = "spinning";
    pickedStudent = null;

    let tick = 0;
    const totalTicks = 30 + Math.floor(Math.random() * 20);
    let delay = 50;

    function animate() {
      const randomStudent = students[Math.floor(Math.random() * students.length)];
      displayName = randomStudent.name;
      tick++;

      if (tick >= totalTicks) {
        // Final pick
        pickedStudent = students[Math.floor(Math.random() * students.length)];
        displayName = pickedStudent.name;
        phase = "done";
        return;
      }

      // Slow down gradually
      if (tick > totalTicks * 0.6) {
        delay = 50 + (tick - totalTicks * 0.6) * 20;
      }

      setTimeout(animate, delay);
    }

    animate();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
    if (e.key === " " || e.key === "Enter") {
      if (phase === "idle" || phase === "done") startPick();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="overlay" onclick={onClose} role="dialog">
  <div class="picker-modal" onclick={(e) => e.stopPropagation()} role="document">
    <button class="close-btn" onclick={onClose}>✕</button>

    <h2>Zufällig aufrufen</h2>

    <div class="display" class:spinning={phase === 'spinning'} class:done={phase === 'done'}>
      {#if phase === 'idle'}
        <span class="placeholder">🎲</span>
      {:else}
        <span class="picked-name">{displayName}</span>
      {/if}
    </div>

    {#if pickedStudent?.notes && phase === 'done'}
      <div class="note">📝 {pickedStudent.notes}</div>
    {/if}

    <button
      class="primary pick-btn"
      onclick={startPick}
      disabled={phase === 'spinning' || students.length === 0}
    >
      {phase === 'done' ? '🔄 Nochmal' : '🎲 Los!'}
    </button>

    {#if students.length === 0}
      <p class="warning">Keine Schüler in dieser Klasse.</p>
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

  .picker-modal {
    background: var(--bg-light);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 32px;
    min-width: 360px;
    max-width: 500px;
    text-align: center;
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

  .close-btn:hover {
    color: var(--text);
  }

  h2 {
    margin-bottom: 24px;
    font-size: 18px;
  }

  .display {
    background: var(--bg);
    border: 2px solid var(--border);
    border-radius: var(--radius);
    padding: 32px 24px;
    margin-bottom: 20px;
    min-height: 100px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: border-color 0.3s;
  }

  .display.spinning {
    border-color: var(--accent);
  }

  .display.done {
    border-color: var(--success);
    background: rgba(46, 204, 113, 0.05);
  }

  .placeholder {
    font-size: 48px;
  }

  .picked-name {
    font-size: 28px;
    font-weight: 700;
  }

  .spinning .picked-name {
    opacity: 0.7;
  }

  .done .picked-name {
    opacity: 1;
  }

  .note {
    color: var(--text-muted);
    font-size: 13px;
    margin-bottom: 16px;
  }

  .pick-btn {
    font-size: 16px;
    padding: 10px 32px;
  }

  .warning {
    color: var(--danger);
    font-size: 13px;
    margin-top: 12px;
  }
</style>
