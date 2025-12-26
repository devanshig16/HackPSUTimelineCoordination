import { TeamId } from "./index";

export type TaskStatus = "planned" | "in-progress" | "completed";

export interface Task {
  id: string;
  teamId: TeamId;
  title: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  status: TaskStatus;
  notes?: string;
  isLocked?: boolean; // Fixed date task that cannot be moved/resized
  dependsOn?: string[]; // Array of task IDs that must be completed first
  createdBy?: TeamId; // Team that created the task (for permission checks)
}

