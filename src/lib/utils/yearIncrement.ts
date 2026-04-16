import { parseGrade } from "../types";

export interface YearIncrementPreview {
  classId: string;
  oldName: string;
  newName: string;
  oldGrade: number | null;
  newGrade: number | null;
}

/**
 * Increment the grade number in a class name.
 * "7-1" → "8-1", "10-3" → "11-3", "Mathe-LK" → "Mathe-LK" (unchanged)
 */
export function incrementClassName(name: string): string {
  return name.replace(/^(\d+)/, (match) => {
    return String(parseInt(match, 10) + 1);
  });
}

export function generatePreview(
  classes: { id: string; name: string }[]
): YearIncrementPreview[] {
  return classes.map((c) => {
    const newName = incrementClassName(c.name);
    return {
      classId: c.id,
      oldName: c.name,
      newName,
      oldGrade: parseGrade(c.name),
      newGrade: parseGrade(newName),
    };
  });
}
