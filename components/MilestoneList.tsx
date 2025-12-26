import { Milestone, Team, TeamId } from "@/types";
import MilestoneCard from "./MilestoneCard";

interface MilestoneListProps {
  milestones: Milestone[];
  teams: Record<TeamId, Team>;
  blockedMilestoneIds: Set<string>;
  onUpdateStatus: (milestoneId: string, status: Milestone["status"]) => void;
  onEdit?: (milestone: Milestone) => void;
  isReadOnly?: boolean;
}

export default function MilestoneList({
  milestones,
  teams,
  blockedMilestoneIds,
  onUpdateStatus,
  onEdit,
  isReadOnly = false,
}: MilestoneListProps) {
  // Group milestones by status
  const grouped = {
    complete: milestones.filter((m) => m.status === "complete"),
    "in_progress": milestones.filter((m) => m.status === "in_progress"),
    blocked: milestones.filter(
      (m) => m.status === "blocked" || blockedMilestoneIds.has(m.id)
    ),
    "not_started": milestones.filter(
      (m) => m.status === "not_started" && !blockedMilestoneIds.has(m.id)
    ),
  };

  return (
    <div className="space-y-8">
      {/* Blocked Milestones */}
      {grouped.blocked.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4 text-red-600">
            Blocked ({grouped.blocked.length})
          </h2>
          <div className="space-y-4">
            {grouped.blocked.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                team={teams[milestone.team]}
                allMilestones={milestones}
                isBlocked={true}
                onUpdateStatus={onUpdateStatus}
                onEdit={onEdit}
                isReadOnly={isReadOnly}
              />
            ))}
          </div>
        </div>
      )}

      {/* In Progress */}
      {grouped["in_progress"].length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4 text-blue-600">
            In Progress ({grouped["in_progress"].length})
          </h2>
          <div className="space-y-4">
            {grouped["in_progress"].map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                team={teams[milestone.team]}
                allMilestones={milestones}
                onUpdateStatus={onUpdateStatus}
              />
            ))}
          </div>
        </div>
      )}

      {/* Available to Start */}
      {grouped["not_started"].length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4 text-green-600">
            Available to Start ({grouped["not_started"].length})
          </h2>
          <div className="space-y-4">
            {grouped["not_started"].map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                team={teams[milestone.team]}
                allMilestones={milestones}
                onUpdateStatus={onUpdateStatus}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed */}
      {grouped.complete.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4 text-gray-600">
            Complete ({grouped.complete.length})
          </h2>
          <div className="space-y-4">
            {grouped.complete.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                team={teams[milestone.team]}
                allMilestones={milestones}
                onUpdateStatus={onUpdateStatus}
              />
            ))}
          </div>
        </div>
      )}

      {milestones.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No milestones match the selected filters.
        </div>
      )}
    </div>
  );
}

