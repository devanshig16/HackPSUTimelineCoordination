export type NotificationType = "due_soon" | "blocking" | "at_risk";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  milestoneId: string;
  teamId: string;
  timestamp: Date;
  read: boolean;
}

