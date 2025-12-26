import { Milestone, MilestoneStatus } from "@/types";
import { Task, TaskStatus } from "@/types/task";

/**
 * Convert MilestoneStatus to TaskStatus
 */
function milestoneStatusToTaskStatus(status: MilestoneStatus): TaskStatus {
  switch (status) {
    case "not_started":
      return "planned";
    case "in_progress":
      return "in-progress";
    case "complete":
      return "completed";
    case "blocked":
      return "planned"; // Blocked milestones become planned tasks
    default:
      return "planned";
  }
}

/**
 * Convert TaskStatus to MilestoneStatus
 */
function taskStatusToMilestoneStatus(status: TaskStatus): MilestoneStatus {
  switch (status) {
    case "planned":
      return "not_started";
    case "in-progress":
      return "in_progress";
    case "completed":
      return "complete";
    default:
      return "not_started";
  }
}

/**
 * Convert Milestone to Task
 */
export function milestoneToTask(milestone: Milestone): Task {
  return {
    id: milestone.id,
    teamId: milestone.team,
    title: milestone.title,
    startDate: milestone.startDate.toISOString(),
    endDate: milestone.endDate.toISOString(),
    status: milestoneStatusToTaskStatus(milestone.status),
    isLocked: milestone.type === "fixed",
    dependsOn: milestone.dependencies.length > 0 ? milestone.dependencies : undefined,
    createdBy: milestone.type === "fixed" ? "co-executive" : undefined,
  };
}

/**
 * Convert Task to Milestone (for creating/updating)
 */
export function taskToMilestone(task: Omit<Task, "id">): Omit<Milestone, "id" | "status"> {
  return {
    title: task.title,
    team: task.teamId,
    startDate: new Date(task.startDate),
    endDate: new Date(task.endDate),
    type: task.isLocked ? "fixed" : "flexible",
    dependencies: task.dependsOn || [],
  };
}

/**
 * Convert array of Milestones to Tasks
 */
export function milestonesToTasks(milestones: Milestone[]): Task[] {
  return milestones.map(milestoneToTask);
}

/**
 * Convert Task updates to Milestone updates
 */
export function taskUpdatesToMilestoneUpdates(updates: Partial<Task>): Partial<Milestone> {
  const milestoneUpdates: Partial<Milestone> = {};
  
  if (updates.title !== undefined) milestoneUpdates.title = updates.title;
  if (updates.teamId !== undefined) milestoneUpdates.team = updates.teamId;
  if (updates.startDate !== undefined) milestoneUpdates.startDate = new Date(updates.startDate);
  if (updates.endDate !== undefined) milestoneUpdates.endDate = new Date(updates.endDate);
  if (updates.isLocked !== undefined) milestoneUpdates.type = updates.isLocked ? "fixed" : "flexible";
  if (updates.dependsOn !== undefined) milestoneUpdates.dependencies = updates.dependsOn;
  if (updates.status !== undefined) {
    milestoneUpdates.status = taskStatusToMilestoneStatus(updates.status);
  }
  
  return milestoneUpdates;
}

