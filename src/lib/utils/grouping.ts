import type { Student } from "../types";
import { shuffle } from "./shuffle";

export interface GroupResult {
  groups: Student[][];
}

/**
 * Form groups purely randomly.
 */
export function formRandomGroups(
  students: Student[],
  groupCount: number
): GroupResult {
  const shuffled = shuffle([...students]);
  const groups: Student[][] = Array.from({ length: groupCount }, () => []);
  shuffled.forEach((s, i) => {
    groups[i % groupCount].push(s);
  });
  return { groups };
}

/**
 * Form groups respecting constraints (must_be_with, must_separate_from).
 * Looks random but actually places constrained students first, then fills randomly.
 */
export function formConstrainedGroups(
  students: Student[],
  groupCount: number
): GroupResult {
  const groups: Student[][] = Array.from({ length: groupCount }, () => []);
  const placed = new Set<string>();

  // Build constraint index
  const mustBeWith = new Map<string, Set<string>>();
  const mustSeparate = new Map<string, Set<string>>();

  for (const s of students) {
    if (s.constraints.must_be_with.length > 0) {
      if (!mustBeWith.has(s.id)) mustBeWith.set(s.id, new Set());
      for (const partnerId of s.constraints.must_be_with) {
        mustBeWith.get(s.id)!.add(partnerId);
        if (!mustBeWith.has(partnerId)) mustBeWith.set(partnerId, new Set());
        mustBeWith.get(partnerId)!.add(s.id);
      }
    }
    if (s.constraints.must_separate_from.length > 0) {
      if (!mustSeparate.has(s.id)) mustSeparate.set(s.id, new Set());
      for (const enemyId of s.constraints.must_separate_from) {
        mustSeparate.get(s.id)!.add(enemyId);
        if (!mustSeparate.has(enemyId))
          mustSeparate.set(enemyId, new Set());
        mustSeparate.get(enemyId)!.add(s.id);
      }
    }
  }

  // First pass: place "must be with" clusters
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const visited = new Set<string>();

  function buildCluster(id: string, cluster: Set<string>) {
    if (visited.has(id)) return;
    visited.add(id);
    cluster.add(id);
    const partners = mustBeWith.get(id);
    if (partners) {
      for (const pid of partners) {
        buildCluster(pid, cluster);
      }
    }
  }

  const clusters: Set<string>[] = [];
  for (const s of students) {
    if (!visited.has(s.id) && mustBeWith.has(s.id)) {
      const cluster = new Set<string>();
      buildCluster(s.id, cluster);
      clusters.push(cluster);
    }
  }

  // Place clusters in groups
  const shuffledClusters = shuffle([...clusters]);
  for (const cluster of shuffledClusters) {
    // Find best group: no separation conflicts, smallest group
    let bestGroup = -1;
    let bestSize = Infinity;

    for (let g = 0; g < groupCount; g++) {
      const hasConflict = groups[g].some((member) => {
        for (const cid of cluster) {
          if (mustSeparate.get(cid)?.has(member.id)) return true;
        }
        return false;
      });
      if (!hasConflict && groups[g].length < bestSize) {
        bestSize = groups[g].length;
        bestGroup = g;
      }
    }

    if (bestGroup === -1) {
      // Fallback: just pick smallest group
      bestGroup = groups.reduce(
        (min, g, i) => (g.length < groups[min].length ? i : min),
        0
      );
    }

    for (const id of cluster) {
      const student = studentMap.get(id);
      if (student) {
        groups[bestGroup].push(student);
        placed.add(id);
      }
    }
  }

  // Second pass: place remaining students randomly, respecting separation
  const remaining = shuffle(students.filter((s) => !placed.has(s.id)));

  for (const student of remaining) {
    let bestGroup = -1;
    let bestSize = Infinity;

    for (let g = 0; g < groupCount; g++) {
      const hasConflict = groups[g].some((member) =>
        mustSeparate.get(student.id)?.has(member.id)
      );
      if (!hasConflict && groups[g].length < bestSize) {
        bestSize = groups[g].length;
        bestGroup = g;
      }
    }

    if (bestGroup === -1) {
      bestGroup = groups.reduce(
        (min, g, i) => (g.length < groups[min].length ? i : min),
        0
      );
    }

    groups[bestGroup].push(student);
  }

  return { groups };
}
