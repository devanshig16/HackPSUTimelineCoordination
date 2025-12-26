// Team types
export type TeamId = 
  | "co-executive"
  | "education"
  | "finance"
  | "marketing"
  | "sponsorship"
  | "logistics"
  | "entertainment"
  | "design"
  | "technology";

export interface Team {
  id: TeamId;
  name: string;
  color: string;
}

// Milestone types
export type MilestoneType = "fixed" | "flexible";
export type MilestoneStatus = "not_started" | "in_progress" | "blocked" | "complete";

/**
 * Phase 2: Formalized Milestone Data Model
 */
export interface Milestone {
  id: string;
  title: string;
  team: TeamId;
  startDate: Date;
  endDate: Date;
  type: MilestoneType;
  status: MilestoneStatus;
  dependencies: string[]; // Array of milestone IDs that must be completed first
}

// Timeline view types
export interface TimelineView {
  milestones: Milestone[];
  startDate: Date;
  endDate: Date;
}

// Dependency graph types
export interface DependencyNode {
  milestoneId: string;
  milestone: Milestone;
  dependsOn: DependencyNode[];
  blocking: DependencyNode[];
}

