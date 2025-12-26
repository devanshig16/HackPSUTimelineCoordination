import { Milestone, Team, TeamId } from "@/types";
import { areDependenciesMet, getBlockedTeams } from "@/utils/dependencies";
import { TEAMS } from "@/data/teams";

interface MilestoneCardProps {
  milestone: Milestone;
  team: Team;
  allMilestones: Milestone[];
  isBlocked?: boolean;
  onUpdateStatus: (milestoneId: string, status: Milestone["status"]) => void;
  onEdit?: (milestone: Milestone) => void;
  isReadOnly?: boolean;
}

export default function MilestoneCard({
  milestone,
  team,
  allMilestones,
  isBlocked = false,
  onUpdateStatus,
  onEdit,
  isReadOnly = false,
}: MilestoneCardProps) {
  const dependenciesMet = areDependenciesMet(milestone, allMilestones);
  const blockedTeams = getBlockedTeams(milestone.id, allMilestones);
  const isBlockingOthers = blockedTeams.length > 0;

  const statusColors = {
    "not_started": "bg-gray-100 text-gray-700 border-gray-300",
    "in_progress": "bg-blue-100 text-blue-700 border-blue-300",
    blocked: "bg-red-100 text-red-700 border-red-300",
    complete: "bg-green-100 text-green-700 border-green-300",
  };

  const statusLabels = {
    "not_started": "Not Started",
    "in_progress": "In Progress",
    blocked: "Blocked",
    complete: "Complete",
  };

  return (
    <div
      className={`border-2 rounded-xl p-5 shadow-sm hover:shadow-md transition-all ${
        statusColors[milestone.status]
      } ${isBlocked && milestone.status !== "blocked" ? "opacity-60" : ""} ${
        isBlockingOthers && milestone.status !== "complete"
          ? "ring-2 ring-red-500 ring-offset-2"
          : ""
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2.5 mb-2 flex-wrap">
            <h3 className="font-bold text-lg text-gray-900">{milestone.title}</h3>
            <span
              className="px-3 py-1 rounded-md text-xs font-semibold text-white shadow-sm"
              style={{ backgroundColor: team.color }}
            >
              {team.name}
            </span>
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-200 text-gray-700 border border-gray-300">
              {milestone.type === "fixed" ? "Fixed" : "Flexible"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-6 flex-wrap">
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1.5">Status:</label>
            <select
              value={milestone.status}
              onChange={(e) => {
                const newStatus = e.target.value as Milestone["status"];
                onUpdateStatus(milestone.id, newStatus);
              }}
              disabled={isReadOnly || (!dependenciesMet && milestone.dependencies.length > 0 && milestone.status !== "blocked")}
              className={`text-sm font-bold px-3 py-1.5 rounded-lg border-2 transition-colors ${
                isReadOnly || (!dependenciesMet && milestone.dependencies.length > 0 && milestone.status !== "blocked")
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed border-gray-300"
                  : "bg-white border-gray-300 cursor-pointer hover:border-gray-400"
              }`}
              title={
                isReadOnly
                  ? "Read-only: Semester is completed"
                  : !dependenciesMet && milestone.dependencies.length > 0 && milestone.status !== "blocked"
                  ? "Cannot change status: dependencies are not complete"
                  : "Change milestone status"
              }
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="blocked">Blocked</option>
              <option value="complete" disabled={!dependenciesMet && milestone.dependencies.length > 0}>
                Complete
              </option>
            </select>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-600 block mb-1">Date Range:</span>
            <span className="font-bold text-sm">
              {milestone.startDate.toLocaleDateString()} - {milestone.endDate.toLocaleDateString()}
            </span>
          </div>
        </div>

        {milestone.dependencies.length > 0 && (
          <div className="text-xs text-gray-600">
            Depends on: {milestone.dependencies.length} milestone(s)
            {!dependenciesMet && (
              <span className="ml-1 text-red-600 font-semibold">⚠ Blocked</span>
            )}
          </div>
        )}
      </div>

      {/* Blocking Information */}
      <div className="mt-3 pt-3 border-t-2 border-gray-300">
        {isBlockingOthers ? (
          <div className="text-xs">
            <span className="font-bold text-red-600">⚠ Blocking: </span>
            <span className="text-gray-700 font-medium">
              {blockedTeams.map((teamId) => TEAMS[teamId as TeamId].name).join(", ")}
            </span>
          </div>
        ) : (
          <div className="text-xs text-gray-500 font-medium">No downstream dependencies</div>
        )}
      </div>

      {milestone.dependencies.length > 0 && (
        <div className="mt-3 pt-3 border-t-2 border-gray-300">
          <div className="text-xs text-gray-600 font-medium">
            Dependencies: {milestone.dependencies.join(", ")}
          </div>
        </div>
      )}

      {/* Blocked Warning */}
      {milestone.dependencies.length > 0 && !dependenciesMet && milestone.status !== "blocked" && (
        <div className="mt-3 p-3 bg-red-50 border-2 border-red-300 rounded-lg text-xs text-red-700 shadow-sm">
          <span className="font-bold">⚠ Blocked:</span> Waiting for {milestone.dependencies.length} dependency milestone(s) to complete
        </div>
      )}

      {/* Blocking Warning */}
      {isBlockingOthers && milestone.status !== "complete" && (
        <div className="mt-3 p-3 bg-yellow-50 border-2 border-yellow-300 rounded-lg text-xs text-yellow-700 shadow-sm">
          <span className="font-bold">⚠ This milestone is blocking other teams:</span> {blockedTeams.map((teamId) => TEAMS[teamId as TeamId].name).join(", ")}
        </div>
      )}

      <div className="mt-4 flex gap-2 items-center justify-end">
        {onEdit && (
          <button
            onClick={() => onEdit(milestone)}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-all shadow-sm hover:shadow"
            title="Edit milestone"
          >
            Edit
          </button>
        )}
      </div>
    </div>
  );
}

