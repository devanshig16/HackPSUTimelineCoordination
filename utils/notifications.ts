import { Milestone } from "@/types";
import { Notification, NotificationType } from "@/types/notifications";
import { getBlockedTeams, areDependenciesMet } from "./dependencies";
import { TEAMS } from "@/data/teams";

// Number of days before a milestone is considered "due soon"
const DUE_SOON_DAYS = 7;

// Number of days before a fixed milestone with incomplete deps triggers notification
const APPROACHING_DAYS = 14;

/**
 * Generates notifications for milestones
 */
export function generateNotifications(
  milestones: Milestone[]
): Notification[] {
  const notifications: Notification[] = [];
  const today = new Date();
  const dueSoonDate = new Date(today);
  dueSoonDate.setDate(dueSoonDate.getDate() + DUE_SOON_DAYS);
  const approachingDate = new Date(today);
  approachingDate.setDate(approachingDate.getDate() + APPROACHING_DAYS);

  const processedMilestones = new Set<string>();

  milestones.forEach((milestone) => {
    // 1. Milestone due soon (only if not complete)
    if (
      milestone.status !== "complete" &&
      milestone.endDate >= today &&
      milestone.endDate <= dueSoonDate
    ) {
      const daysUntilDue = Math.ceil(
        (milestone.endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      notifications.push({
        id: `due_soon_${milestone.id}`,
        type: "due_soon",
        title: "Milestone Due Soon",
        message: `${milestone.title} is due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`,
        milestoneId: milestone.id,
        teamId: milestone.team,
        timestamp: new Date(),
        read: false,
      });
      processedMilestones.add(milestone.id);
    }

    // 2. Milestone is blocking other teams (only if not complete)
    if (milestone.status !== "complete") {
      const blockedTeamIds = getBlockedTeams(milestone.id, milestones);
      if (blockedTeamIds.length > 0) {
        // Only add one notification per blocking milestone
        const blockedTeamNames = blockedTeamIds
          .map((teamId) => TEAMS[teamId as keyof typeof TEAMS]?.name || teamId)
          .join(", ");
        notifications.push({
          id: `blocking_${milestone.id}`,
          type: "blocking",
          title: "Milestone Blocking Other Teams",
          message: `${milestone.title} is blocking ${blockedTeamIds.length} team${blockedTeamIds.length !== 1 ? "s" : ""}: ${blockedTeamNames}`,
          milestoneId: milestone.id,
          teamId: milestone.team,
          timestamp: new Date(),
          read: false,
        });
        processedMilestones.add(milestone.id);
      }
    }

    // 3. Fixed milestone approaching with incomplete dependencies
    if (
      milestone.type === "fixed" &&
      milestone.status !== "complete" &&
      milestone.endDate >= today &&
      milestone.endDate <= approachingDate
    ) {
      const hasIncompleteDeps = !areDependenciesMet(milestone, milestones);
      if (hasIncompleteDeps && milestone.dependencies.length > 0) {
        const daysUntilDue = Math.ceil(
          (milestone.endDate.getTime() - today.getTime()) /
            (1000 * 60 * 60 * 24)
        );
        notifications.push({
          id: `at_risk_${milestone.id}`,
          type: "at_risk",
          title: "Fixed Milestone At Risk",
          message: `${milestone.title} is due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""} but has incomplete dependencies`,
          milestoneId: milestone.id,
          teamId: milestone.team,
          timestamp: new Date(),
          read: false,
        });
        processedMilestones.add(milestone.id);
      }
    }
  });

  return notifications;
}

/**
 * Gets the color/style for a notification type
 */
export function getNotificationColor(type: NotificationType): string {
  switch (type) {
    case "due_soon":
      return "text-blue-600 bg-blue-50 border-blue-200";
    case "blocking":
      return "text-orange-600 bg-orange-50 border-orange-200";
    case "at_risk":
      return "text-red-600 bg-red-50 border-red-200";
    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
}

/**
 * Gets the icon for a notification type
 */
export function getNotificationIcon(type: NotificationType): string {
  switch (type) {
    case "due_soon":
      return "📅";
    case "blocking":
      return "⚠️";
    case "at_risk":
      return "🚨";
    default:
      return "ℹ️";
  }
}

