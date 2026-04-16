export interface StudentConstraints {
  must_separate_from: string[];
  must_be_with: string[];
}

export interface DailyNote {
  id: string;
  date: string; // ISO date "YYYY-MM-DD"
  category: string; // e.g. "homework_forgotten", "well_done", "bonus", "custom"
  label: string; // display text
  checked: boolean;
  text?: string; // optional free text
}

export interface Student {
  id: string;
  name: string;
  notes: string;
  daily_notes: DailyNote[];
  constraints: StudentConstraints;
}

export interface SeatingPlan {
  id: string;
  name: string;
  rows: number;
  columns: number;
  seats: Record<string, string | null>;
  tafel_position?: "top" | "bottom";
}

export interface Class {
  id: string;
  name: string;
  grade: number | null;
  students: Student[];
  seating_plans: SeatingPlan[];
}

export interface Settings {
  hotkey: string;
  last_opened_class_id: string | null;
}

export interface AppData {
  settings: Settings;
  classes: Class[];
}

export function newId(): string {
  return crypto.randomUUID();
}

export const NOTE_CATEGORIES = [
  { key: "homework_forgotten", label: "Hausaufgaben vergessen" },
  { key: "well_done", label: "Gut gemacht" },
  { key: "bonus", label: "Bonuspunkte" },
  { key: "disruption", label: "Stört den Unterricht" },
  { key: "participation", label: "Gute Mitarbeit" },
  { key: "material_forgotten", label: "Material vergessen" },
] as const;

export function newDailyNote(category: string, label: string): DailyNote {
  return {
    id: newId(),
    date: new Date().toISOString().slice(0, 10),
    category,
    label,
    checked: true,
    text: "",
  };
}

export function newStudent(name: string): Student {
  return {
    id: newId(),
    name,
    notes: "",
    daily_notes: [],
    constraints: { must_separate_from: [], must_be_with: [] },
  };
}

export function newSeatingPlan(name: string = "Standard"): SeatingPlan {
  return {
    id: newId(),
    name,
    rows: 5,
    columns: 6,
    seats: {},
    tafel_position: "top",
  };
}

export function newClass(name: string): Class {
  const grade = parseGrade(name);
  return {
    id: newId(),
    name,
    grade,
    students: [],
    seating_plans: [newSeatingPlan()],
  };
}

export function parseGrade(className: string): number | null {
  const match = className.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}
