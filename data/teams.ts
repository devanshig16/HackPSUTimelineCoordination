import { Team, TeamId } from "@/types";

export const TEAMS: Record<TeamId, Team> = {
  "co-executive": {
    id: "co-executive",
    name: "Co-Executive",
    color: "#8b5cf6", // Purple
  },
  education: {
    id: "education",
    name: "Education",
    color: "#3b82f6", // Blue
  },
  finance: {
    id: "finance",
    name: "Finance",
    color: "#10b981", // Green
  },
  marketing: {
    id: "marketing",
    name: "Marketing",
    color: "#f59e0b", // Amber
  },
  sponsorship: {
    id: "sponsorship",
    name: "Sponsorship",
    color: "#ef4444", // Red
  },
  logistics: {
    id: "logistics",
    name: "Logistics",
    color: "#06b6d4", // Cyan
  },
  entertainment: {
    id: "entertainment",
    name: "Entertainment",
    color: "#ec4899", // Pink
  },
  design: {
    id: "design",
    name: "Design",
    color: "#f97316", // Orange
  },
  technology: {
    id: "technology",
    name: "Technology",
    color: "#6366f1", // Indigo
  },
};

export const TEAM_LIST: Team[] = Object.values(TEAMS);

