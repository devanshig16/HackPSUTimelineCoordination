import { Task } from "@/types/task";

const STORAGE_KEY = "hackpsu-timeline-tasks";

export function loadTasks(): Task[] {
  if (typeof window === "undefined") return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const tasks = JSON.parse(stored);
    // Ensure dates are strings (localStorage serializes them)
    return tasks.map((task: Task) => ({
      ...task,
      startDate: task.startDate,
      endDate: task.endDate,
    }));
  } catch (error) {
    console.error("Error loading tasks from localStorage:", error);
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  if (typeof window === "undefined") return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Error saving tasks to localStorage:", error);
  }
}

