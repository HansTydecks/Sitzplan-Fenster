<script lang="ts">
  import type { Class } from "../types";

  let { cls }: { cls: Class } = $props();

  let sortBy = $state<"name" | "seat">("name");

  const sortedStudents = $derived(() => {
    const plan = cls.seating_plans[0];
    if (!plan) return cls.students.map((s) => ({ ...s, seatLabel: "-" }));

    // Build reverse mapping: student id → seat position
    const seatMap = new Map<string, string>();
    for (const [key, val] of Object.entries(plan.seats)) {
      if (val && val !== "__blocked__") {
        const [r, c] = key.split("-").map(Number);
        seatMap.set(val, `R${r + 1} S${c + 1}`);
      }
    }

    const list = cls.students.map((s) => ({
      ...s,
      seatLabel: seatMap.get(s.id) ?? "-",
    }));

    if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name, "de"));
    } else {
      list.sort((a, b) => a.seatLabel.localeCompare(b.seatLabel, "de", { numeric: true }));
    }

    return list;
  });
</script>

<div class="student-list-view">
  <table>
    <thead>
      <tr>
        <th class="num">#</th>
        <th class="sortable" class:active={sortBy === 'name'} onclick={() => sortBy = 'name'}>
          Name {sortBy === 'name' ? '▼' : ''}
        </th>
        <th class="sortable" class:active={sortBy === 'seat'} onclick={() => sortBy = 'seat'}>
          Sitzplatz {sortBy === 'seat' ? '▼' : ''}
        </th>
        <th>Notizen</th>
      </tr>
    </thead>
    <tbody>
      {#each sortedStudents() as student, i (student.id)}
        <tr>
          <td class="num">{i + 1}</td>
          <td class="name">{student.name}</td>
          <td class="seat">{student.seatLabel}</td>
          <td class="notes">{student.notes || '-'}</td>
        </tr>
      {/each}
    </tbody>
  </table>

  {#if cls.students.length === 0}
    <div class="empty">Noch keine Schüler. Klicke "Bearbeiten" um Schüler hinzuzufügen.</div>
  {/if}
</div>

<style>
  .student-list-view {
    max-width: 800px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th, td {
    text-align: left;
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
  }

  th {
    font-size: 12px;
    text-transform: uppercase;
    color: var(--text-muted);
    font-weight: 600;
    letter-spacing: 0.5px;
  }

  th.sortable {
    cursor: pointer;
  }

  th.sortable:hover {
    color: var(--text);
  }

  th.active {
    color: var(--accent);
  }

  .num {
    width: 40px;
    color: var(--text-muted);
  }

  .name {
    font-weight: 500;
  }

  .seat {
    color: var(--text-muted);
    font-size: 13px;
  }

  .notes {
    color: var(--text-muted);
    font-size: 13px;
    max-width: 250px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  tr:hover {
    background: rgba(255,255,255,0.03);
  }

  .empty {
    color: var(--text-muted);
    text-align: center;
    padding: 40px;
  }
</style>
