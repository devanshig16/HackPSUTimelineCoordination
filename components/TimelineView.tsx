"use client";

import { Milestone, Team, TeamId } from "@/types";
import { useMemo } from "react";
import MilestoneCard from "./MilestoneCard";

interface TimelineViewProps {
  milestones: Milestone[];
  teams: Record<TeamId, Team>;
  onUpdateStatus: (milestoneId: string, status: Milestone["status"]) => void;
}

export default function TimelineView({
  milestones,
  teams,
  onUpdateStatus,
}: TimelineViewProps) {
  // Calculate timeline bounds
  const { startDate, endDate, timelineWidth } = useMemo(() => {
    const startDates = milestones.map((m) => m.startDate.getTime());
    const endDates = milestones.map((m) => m.endDate.getTime());
    
    if (startDates.length === 0) {
      const today = new Date();
      return {
        startDate: today,
        endDate: new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000), // 90 days
        timelineWidth: 1000,
      };
    }

    const minDate = new Date(Math.min(...startDates));
    const maxDate = new Date(Math.max(...endDates));
    
    // Add some padding
    const paddingDays = 7;
    minDate.setDate(minDate.getDate() - paddingDays);
    maxDate.setDate(maxDate.getDate() + paddingDays);

    const daysDiff = Math.ceil(
      (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      startDate: minDate,
      endDate: maxDate,
      timelineWidth: Math.max(1000, daysDiff * 10),
    };
  }, [milestones]);

  const getPosition = (date: Date | undefined): number => {
    if (!date) return 0;
    const daysDiff = Math.ceil(
      (date.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const totalDays = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return (daysDiff / totalDays) * 100;
  };

  // Group milestones by team for better visualization
  const milestonesByTeam = useMemo(() => {
    const grouped: Record<TeamId, Milestone[]> = {} as Record<TeamId, Milestone[]>;
    milestones.forEach((m) => {
      if (!grouped[m.team]) {
        grouped[m.team] = [];
      }
      grouped[m.team].push(m);
    });
    return grouped;
  }, [milestones]);

  return (
    <div className="space-y-6">
      {/* Timeline Header */}
      <div className="relative h-12 bg-gray-100 rounded-lg p-2">
        <div className="relative h-full">
          {milestones
            .filter((m) => m.type === "fixed")
            .map((milestone) => (
              <div
                key={milestone.id}
                className="absolute top-0 h-full flex items-center"
                style={{ left: `${getPosition(milestone.endDate)}%` }}
              >
                <div
                  className="w-1 h-full"
                  style={{ backgroundColor: teams[milestone.team].color }}
                />
                <div className="ml-2 text-xs font-medium text-gray-700 whitespace-nowrap">
                  {milestone.endDate.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Milestones by Team */}
      <div className="space-y-8">
        {Object.entries(milestonesByTeam).map(([teamId, teamMilestones]) => (
          <div key={teamId}>
            <h3
              className="text-lg font-semibold mb-3 pb-2 border-b-2"
              style={{
                borderColor: teams[teamId as TeamId].color,
                color: teams[teamId as TeamId].color,
              }}
            >
              {teams[teamId as TeamId].name}
            </h3>
            
            {/* Timeline for this team */}
            <div className="relative mb-4" style={{ height: "60px" }}>
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 transform -translate-y-1/2" />
              {teamMilestones.map((milestone) => {
                  const position = getPosition(milestone.endDate);
                  const statusColor = {
                    "not_started": "#9ca3af",
                    "in_progress": "#3b82f6",
                    blocked: "#ef4444",
                    complete: "#10b981",
                  }[milestone.status];

                  return (
                    <div
                      key={milestone.id}
                      className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                      style={{ left: `${position}%` }}
                    >
                      <div
                        className="w-4 h-4 rounded-full border-2 border-white shadow-lg"
                        style={{ backgroundColor: statusColor }}
                        title={milestone.title}
                      />
                    </div>
                  );
                })}
            </div>

            {/* Milestone cards for this team */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teamMilestones.map((milestone) => (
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
        ))}
      </div>

      {milestones.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No milestones to display.
        </div>
      )}
    </div>
  );
}

