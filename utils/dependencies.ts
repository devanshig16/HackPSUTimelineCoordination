import { Task } from "@/types/task";
import { Milestone, DependencyNode, TeamId } from "@/types";

// ============================================================================
// TASK-RELATED FUNCTIONS (for Gantt timeline)
// ============================================================================

/**
 * Check if all dependencies for a task are completed
 */
export function areDependenciesComplete(task: Task, allTasks: Task[]): boolean {
  if (!task.dependsOn || task.dependsOn.length === 0) {
    return true;
  }

  return task.dependsOn.every((depId) => {
    const depTask = allTasks.find((t) => t.id === depId);
    return depTask?.status === "completed";
  });
}

/**
 * Get incomplete dependencies for a task
 */
export function getIncompleteDependencies(task: Task, allTasks: Task[]): Task[] {
  if (!task.dependsOn || task.dependsOn.length === 0) {
    return [];
  }

  return task.dependsOn
    .map((depId) => allTasks.find((t) => t.id === depId))
    .filter((dep): dep is Task => dep !== undefined && dep.status !== "completed");
}

/**
 * Check if a task has dependency conflicts (starts before dependencies end)
 */
export function hasDependencyConflict(task: Task, allTasks: Task[]): boolean {
  if (!task.dependsOn || task.dependsOn.length === 0) {
    return false;
  }

  const taskStart = new Date(task.startDate);

  return task.dependsOn.some((depId) => {
    const depTask = allTasks.find((t) => t.id === depId);
    if (!depTask) return false;
    
    const depEnd = new Date(depTask.endDate);
    return taskStart < depEnd;
  });
}

// ============================================================================
// MILESTONE-RELATED FUNCTIONS (for original timeline system)
// ============================================================================

/**
 * Check if all dependencies for a milestone are met (completed)
 */
export function areDependenciesMet(milestone: Milestone, allMilestones: Milestone[]): boolean {
  if (!milestone.dependencies || milestone.dependencies.length === 0) {
    return true;
  }

  return milestone.dependencies.every((depId) => {
    const depMilestone = allMilestones.find((m) => m.id === depId);
    return depMilestone?.status === "complete";
  });
}

/**
 * Get teams that are blocked by a milestone (milestones that depend on this one)
 */
export function getBlockedTeams(milestoneId: string, allMilestones: Milestone[]): TeamId[] {
  const blockedMilestones = allMilestones.filter((m) =>
    m.dependencies.includes(milestoneId) && m.status !== "complete"
  );
  
  const blockedTeamIds = new Set<TeamId>();
  blockedMilestones.forEach((m) => {
    blockedTeamIds.add(m.team);
  });
  
  return Array.from(blockedTeamIds);
}

/**
 * Get list of milestone IDs that are currently blocked (have incomplete dependencies)
 */
export function getBlockedMilestones(milestones: Milestone[]): string[] {
  return milestones
    .filter((milestone) => {
      if (milestone.status === "complete") return false;
      if (!milestone.dependencies || milestone.dependencies.length === 0) return false;
      return !areDependenciesMet(milestone, milestones);
    })
    .map((m) => m.id);
}

/**
 * Get milestones that are available to start (no dependencies or all dependencies complete)
 */
export function getAvailableMilestones(milestones: Milestone[]): Milestone[] {
  return milestones.filter((milestone) => {
    if (milestone.status === "complete") return false;
    return areDependenciesMet(milestone, milestones);
  });
}

/**
 * Build a dependency graph structure from milestones
 */
export function buildDependencyGraph(milestones: Milestone[]): DependencyNode[] {
  const nodeMap = new Map<string, DependencyNode>();

  // Create nodes for all milestones
  milestones.forEach((milestone) => {
    nodeMap.set(milestone.id, {
      milestoneId: milestone.id,
      milestone,
      dependsOn: [],
      blocking: [],
    });
  });

  // Build dependency relationships
  milestones.forEach((milestone) => {
    const node = nodeMap.get(milestone.id);
    if (!node) return;

    // Add dependencies (what this milestone depends on)
    milestone.dependencies.forEach((depId) => {
      const depNode = nodeMap.get(depId);
      if (depNode) {
        node.dependsOn.push(depNode);
        depNode.blocking.push(node);
      }
    });
  });

  return Array.from(nodeMap.values());
}
