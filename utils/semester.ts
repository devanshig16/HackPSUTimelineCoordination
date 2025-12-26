import { Semester } from "@/types/semester";
import { Milestone } from "@/types";

const STORAGE_KEY = "hackpsu_semesters";
const CURRENT_SEMESTER_KEY = "hackpsu_current_semester_id";

/**
 * Get all semesters from localStorage
 */
export function getSemestersFromStorage(): Semester[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const data = JSON.parse(stored);
    // Convert date strings back to Date objects
    return data.map((sem: any) => ({
      ...sem,
      startDate: new Date(sem.startDate),
      endDate: new Date(sem.endDate),
      milestones: sem.milestones.map((m: any) => ({
        ...m,
        startDate: new Date(m.startDate),
        endDate: new Date(m.endDate),
      })),
    }));
  } catch (error) {
    console.error("Error loading semesters from storage:", error);
    return [];
  }
}

/**
 * Save semesters to localStorage
 */
export function saveSemestersToStorage(semesters: Semester[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(semesters));
  } catch (error) {
    console.error("Error saving semesters to storage:", error);
  }
}

/**
 * Get current semester ID from localStorage
 */
export function getCurrentSemesterId(): string | null {
  try {
    return localStorage.getItem(CURRENT_SEMESTER_KEY);
  } catch (error) {
    console.error("Error loading current semester ID:", error);
    return null;
  }
}

/**
 * Set current semester ID in localStorage
 */
export function setCurrentSemesterId(semesterId: string): void {
  try {
    localStorage.setItem(CURRENT_SEMESTER_KEY, semesterId);
  } catch (error) {
    console.error("Error saving current semester ID:", error);
  }
}

/**
 * Create a new semester
 */
export function createSemester(
  name: string,
  startDate: Date,
  endDate: Date
): Semester {
  return {
    id: `semester_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    startDate,
    endDate,
    status: "active",
    milestones: [],
  };
}

/**
 * Add a semester to storage
 */
export function addSemester(semester: Semester): void {
  const semesters = getSemestersFromStorage();
  semesters.push(semester);
  saveSemestersToStorage(semesters);
}

/**
 * Update a semester in storage
 */
export function updateSemester(updatedSemester: Semester): void {
  const semesters = getSemestersFromStorage();
  const index = semesters.findIndex((s) => s.id === updatedSemester.id);
  if (index !== -1) {
    semesters[index] = updatedSemester;
    saveSemestersToStorage(semesters);
  }
}

/**
 * Update milestones for a semester
 */
export function updateSemesterMilestones(
  semesterId: string,
  milestones: Milestone[]
): void {
  const semesters = getSemestersFromStorage();
  const index = semesters.findIndex((s) => s.id === semesterId);
  if (index !== -1) {
    semesters[index].milestones = milestones;
    saveSemestersToStorage(semesters);
  }
}

/**
 * Mark a semester as completed
 */
export function markSemesterAsCompleted(semesterId: string): void {
  const semesters = getSemestersFromStorage();
  const index = semesters.findIndex((s) => s.id === semesterId);
  if (index !== -1) {
    semesters[index].status = "completed";
    saveSemestersToStorage(semesters);
  }
}

/**
 * Get a semester by ID
 */
export function getSemesterById(semesterId: string): Semester | null {
  const semesters = getSemestersFromStorage();
  return semesters.find((s) => s.id === semesterId) || null;
}

