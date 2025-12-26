import { Milestone } from "@/types";

/**
 * Checks if two date ranges overlap
 */
function datesOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 <= end2 && start2 <= end1;
}

/**
 * Validates that a fixed milestone doesn't overlap with other fixed milestones
 */
export function validateFixedMilestoneOverlap(
  newMilestone: {
    team: string;
    startDate: Date;
    endDate: Date;
  },
  existingMilestones: Milestone[],
  excludeMilestoneId?: string
): { isValid: boolean; overlappingMilestones: Milestone[] } {
  const overlapping = existingMilestones.filter((milestone) => {
    // Skip the milestone being edited
    if (excludeMilestoneId && milestone.id === excludeMilestoneId) {
      return false;
    }

    // Only check fixed milestones on the same team
    if (milestone.team !== newMilestone.team || milestone.type !== "fixed") {
      return false;
    }

    return datesOverlap(
      newMilestone.startDate,
      newMilestone.endDate,
      milestone.startDate,
      milestone.endDate
    );
  });

  return {
    isValid: overlapping.length === 0,
    overlappingMilestones: overlapping,
  };
}

/**
 * Validates that a flexible milestone doesn't overlap with any fixed milestones
 */
export function validateFlexibleMilestoneOverlap(
  newMilestone: {
    team: string;
    startDate: Date;
    endDate: Date;
  },
  existingMilestones: Milestone[],
  excludeMilestoneId?: string
): { isValid: boolean; overlappingMilestones: Milestone[] } {
  const overlapping = existingMilestones.filter((milestone) => {
    // Skip the milestone being edited
    if (excludeMilestoneId && milestone.id === excludeMilestoneId) {
      return false;
    }

    // Flexible milestones cannot overlap fixed milestones on the same team
    if (milestone.team !== newMilestone.team || milestone.type !== "fixed") {
      return false;
    }

    return datesOverlap(
      newMilestone.startDate,
      newMilestone.endDate,
      milestone.startDate,
      milestone.endDate
    );
  });

  return {
    isValid: overlapping.length === 0,
    overlappingMilestones: overlapping,
  };
}

/**
 * Validates a milestone's dates against existing milestones
 */
export function validateMilestoneDates(
  newMilestone: {
    id?: string;
    team: string;
    type: "fixed" | "flexible";
    startDate: Date;
    endDate: Date;
  },
  existingMilestones: Milestone[]
): { isValid: boolean; error?: string; overlappingMilestones: Milestone[] } {
  // Basic date validation
  if (newMilestone.startDate >= newMilestone.endDate) {
    return {
      isValid: false,
      error: "End date must be after start date",
      overlappingMilestones: [],
    };
  }

  // Validate based on type
  if (newMilestone.type === "fixed") {
    const result = validateFixedMilestoneOverlap(
      newMilestone,
      existingMilestones,
      newMilestone.id
    );
    return {
      isValid: result.isValid,
      error: result.isValid
        ? undefined
        : `This fixed milestone overlaps with ${result.overlappingMilestones.length} other fixed milestone(s)`,
      overlappingMilestones: result.overlappingMilestones,
    };
  } else {
    // Flexible milestone
    const result = validateFlexibleMilestoneOverlap(
      newMilestone,
      existingMilestones,
      newMilestone.id
    );
    return {
      isValid: result.isValid,
      error: result.isValid
        ? undefined
        : `This flexible milestone overlaps with ${result.overlappingMilestones.length} fixed milestone(s)`,
      overlappingMilestones: result.overlappingMilestones,
    };
  }
}

