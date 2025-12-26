import { Milestone } from "./index";

export interface Semester {
  id: string;
  name: string; // e.g., "Fall 2025"
  startDate: Date;
  endDate: Date;
  status: "active" | "completed";
  milestones: Milestone[];
}

