"use client";

import { Milestone, Team, TeamId } from "@/types";
import { useMemo } from "react";
import { areDependenciesMet, getBlockedTeams } from "@/utils/dependencies";

interface SwimlaneTimelineProps {
  milestones: Milestone[];
  teams: Record<TeamId, Team>;
  semesterStart?: Date;
  semesterEnd?: Date;
}

export default function SwimlaneTimeline({
  milestones,
  teams,
  semesterStart,
  semesterEnd,
}: SwimlaneTimelineProps) {
  // Calculate timeline metrics
  const timelineMetrics = useMemo(() => {
    // Use provided semester dates or calculate from milestones
    let startDate: Date;
    let endDate: Date;

    if (semesterStart && semesterEnd) {
      startDate = semesterStart;
      endDate = semesterEnd;
    } else if (milestones.length > 0) {
      const startDates = milestones.map((m) => m.startDate.getTime());
      const endDates = milestones.map((m) => m.endDate.getTime());
      startDate = new Date(Math.min(...startDates));
      endDate = new Date(Math.max(...endDates));
      // Add padding
      startDate.setDate(startDate.getDate() - 7);
      endDate.setDate(endDate.getDate() + 7);
    } else {
      // Fallback
      const today = new Date();
      startDate = today;
      endDate = new Date(today.getTime() + 120 * 24 * 60 * 60 * 1000); // 120 days
    }

    const totalDays =
      Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const pixelsPerDay = 4;
    return {
      startDate,
      endDate,
      totalDays,
      pixelsPerDay,
      timelineWidth: totalDays * pixelsPerDay,
    };
  }, [milestones, semesterStart, semesterEnd]);

  // Group milestones by team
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

  // Calculate position and width for a milestone
  const getMilestonePosition = (milestone: Milestone) => {
    const startDate = milestone.startDate;
    const endDate = milestone.endDate;

    const daysFromStart = Math.ceil(
      (startDate.getTime() - timelineMetrics.startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const duration =
      Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    return {
      left: daysFromStart * timelineMetrics.pixelsPerDay,
      width: Math.max(duration * timelineMetrics.pixelsPerDay, 40), // Minimum width for visibility
    };
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  // Generate month markers
  const monthMarkers = useMemo(() => {
    const markers: { month: string; year: string; date: Date; position: number }[] = [];
    let current = new Date(timelineMetrics.startDate);
    current.setDate(1); // Start from first day of the month
    
    while (current <= timelineMetrics.endDate) {
      const monthName = current.toLocaleDateString("en-US", { month: "short" });
      const year = current.getFullYear().toString();
      
      const daysFromStart = Math.ceil(
        (current.getTime() - timelineMetrics.startDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      markers.push({
        month: monthName,
        year: year,
        date: new Date(current),
        position: daysFromStart * timelineMetrics.pixelsPerDay,
      });

      // Move to first day of next month
      current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    }
    return markers;
  }, [timelineMetrics]);

  // Get all team IDs in order
  const teamOrder: TeamId[] = [
    "co-executive",
    "education",
    "finance",
    "marketing",
    "sponsorship",
    "logistics",
    "entertainment",
    "design",
    "technology",
  ];

  // Calculate dependency arrow paths
  const dependencyArrows = useMemo(() => {
    // Define team order inside useMemo
    const teamOrder: TeamId[] = [
      "co-executive",
      "education",
      "finance",
      "marketing",
      "sponsorship",
      "logistics",
      "entertainment",
      "design",
      "technology",
    ];

    // Helper function to get milestone position
    const getMilestonePosition = (milestone: Milestone) => {
      const startDate = milestone.startDate;
      const endDate = milestone.endDate;

      const daysFromStart = Math.ceil(
        (startDate.getTime() - timelineMetrics.startDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      const duration =
        Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      return {
        left: daysFromStart * timelineMetrics.pixelsPerDay,
        width: Math.max(duration * timelineMetrics.pixelsPerDay, 40),
      };
    };

    const arrows: Array<{
      from: { x: number; y: number; teamIndex: number };
      to: { x: number; y: number; teamIndex: number };
      fromId: string;
      toId: string;
      isBlocked: boolean;
    }> = [];

    const teamPositions: Partial<Record<TeamId, number>> = {};
    let currentY = 0;
    teamOrder.forEach((teamId) => {
      if (milestonesByTeam[teamId]?.length > 0) {
        teamPositions[teamId] = currentY;
        currentY += 84; // 80px swimlane + 4px spacing
      }
    });

    milestones.forEach((milestone) => {
      milestone.dependencies.forEach((depId) => {
        const depMilestone = milestones.find((m) => m.id === depId);
        if (depMilestone) {
          const fromPos = getMilestonePosition(depMilestone);
          const toPos = getMilestonePosition(milestone);
          const fromTeamIndex = teamOrder.indexOf(depMilestone.team);
          const toTeamIndex = teamOrder.indexOf(milestone.team);

          // Calculate Y positions (center of each swimlane)
          const swimlaneHeight = 80;
          const fromY = (teamPositions[depMilestone.team] ?? 0) + swimlaneHeight / 2;
          const toY = (teamPositions[milestone.team] ?? 0) + swimlaneHeight / 2;

          // X positions: end of source milestone, start of target milestone
          const fromX = fromPos.left + fromPos.width;
          const toX = toPos.left;

          const isBlocked = !areDependenciesMet(milestone, milestones);

          arrows.push({
            from: { x: fromX, y: fromY, teamIndex: fromTeamIndex },
            to: { x: toX, y: toY, teamIndex: toTeamIndex },
            fromId: depId,
            toId: milestone.id,
            isBlocked,
          });
        }
      });
    });

    return arrows;
  }, [milestones, milestonesByTeam, timelineMetrics]);

  return (
    <div className="w-full overflow-x-auto">
      {/* Month Header */}
      <div className="relative h-12 border-b-2 border-gray-300 mb-4" style={{ minWidth: timelineMetrics.timelineWidth }}>
        {monthMarkers.map((marker, idx) => (
          <div
            key={idx}
            className="absolute top-0 h-full border-l-2 border-gray-300 flex items-center pl-2"
            style={{ left: `${marker.position}px` }}
          >
            <span className="text-sm font-semibold text-gray-700">{marker.month}</span>
          </div>
        ))}
      </div>

      {/* Swimlanes with Dependency Arrows */}
      <div className="relative" style={{ minWidth: timelineMetrics.timelineWidth }}>
        {/* Dependency Arrows Layer */}
        <div
          className="absolute pointer-events-none z-0"
          style={{
            left: "128px",
            width: timelineMetrics.timelineWidth - 128,
            top: 0,
            height: "100%",
          }}
        >
          <svg
            width={timelineMetrics.timelineWidth - 128}
            height={teamOrder.filter(t => milestonesByTeam[t]?.length > 0).length * 84}
            style={{ display: "block" }}
          >
            {dependencyArrows.map((arrow, idx) => {
              const isCrossTeam = arrow.from.teamIndex !== arrow.to.teamIndex;
              const midX = (arrow.from.x + arrow.to.x) / 2;
              const midY = (arrow.from.y + arrow.to.y) / 2;

              const path = isCrossTeam
                ? `M ${arrow.from.x} ${arrow.from.y} Q ${midX} ${arrow.from.y} ${midX} ${midY} T ${arrow.to.x} ${arrow.to.y}`
                : `M ${arrow.from.x} ${arrow.from.y} L ${arrow.to.x} ${arrow.to.y}`;

              return (
                <g key={`${arrow.fromId}-${arrow.toId}-${idx}`}>
                  <path
                    d={path}
                    stroke={arrow.isBlocked ? "#ef4444" : "#6b7280"}
                    strokeWidth="2"
                    fill="none"
                    strokeDasharray={arrow.isBlocked ? "4,4" : "none"}
                    markerEnd={arrow.isBlocked ? "url(#arrowhead-blocked)" : "url(#arrowhead)"}
                    opacity={arrow.isBlocked ? 0.7 : 0.5}
                  />
                </g>
              );
            })}
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="10"
                refX="9"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 10 3, 0 6" fill="#6b7280" />
              </marker>
              <marker
                id="arrowhead-blocked"
                markerWidth="10"
                markerHeight="10"
                refX="9"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 10 3, 0 6" fill="#ef4444" />
              </marker>
            </defs>
          </svg>
        </div>
        
        <div className="space-y-1 relative z-10">
          {teamOrder.map((teamId) => {
            const team = teams[teamId];
            const teamMilestones = milestonesByTeam[teamId] || [];

            if (teamMilestones.length === 0) return null;

            return (
              <div key={teamId} className="relative">
                {/* Team Label */}
                <div
                  className="absolute left-0 top-0 bottom-0 w-32 flex items-center px-3 bg-gray-50 border-r-2 border-gray-200 z-10"
                  style={{ backgroundColor: `${team.color}15` }}
                >
                  <span
                    className="font-semibold text-sm"
                    style={{ color: team.color }}
                  >
                    {team.name}
                  </span>
                </div>

                {/* Swimlane */}
                <div
                  className="relative h-20 ml-32 border-b border-gray-200 bg-white z-10"
                  style={{ minWidth: timelineMetrics.timelineWidth - 128 }}
                >
                  {teamMilestones.map((milestone) => {
                    const { left, width } = getMilestonePosition(milestone);
                    const isFixed = milestone.type === "fixed";
                    const isBlocked = !areDependenciesMet(milestone, milestones);
                    const hasDependencies = milestone.dependencies.length > 0;
                    const blockedTeams = getBlockedTeams(milestone.id, milestones);
                    const isBlockingOthers = blockedTeams.length > 0 && milestone.status !== "complete";

                    return (
                      <div
                        key={milestone.id}
                        className={`absolute top-2 bottom-2 rounded px-2 py-1 flex flex-col justify-center overflow-hidden ${
                          isBlocked && hasDependencies ? "opacity-60" : ""
                        } ${isBlockingOthers ? "ring-2 ring-red-500 ring-offset-1" : ""}`}
                        style={{
                          left: `${left}px`,
                          width: `${width}px`,
                          backgroundColor: isFixed ? team.color : "white",
                          border: isBlocked && hasDependencies
                            ? `2px dashed ${isFixed ? team.color : "#ef4444"}`
                            : isFixed
                            ? `2px solid ${team.color}`
                            : `2px dashed ${team.color}`,
                          minWidth: "80px",
                          color: isFixed ? "white" : team.color,
                        }}
                        title={`${milestone.title} (${formatDate(milestone.startDate)} - ${formatDate(milestone.endDate)})${isBlocked && hasDependencies ? " [BLOCKED]" : ""}${isBlockingOthers ? " [BLOCKING OTHERS]" : ""}`}
                      >
                        <div className={`text-xs font-semibold truncate ${isFixed ? "text-white" : ""} flex items-center gap-1`}>
                          {isBlocked && hasDependencies && (
                            <span className="text-red-500" title="Blocked by dependencies">⚠</span>
                          )}
                          {isBlockingOthers && (
                            <span className="text-yellow-400" title={`Blocking: ${blockedTeams.join(", ")}`}>🔴</span>
                          )}
                          {milestone.title}
                        </div>
                        <div className={`text-xs ${isFixed ? "text-white opacity-90" : "text-gray-600"}`}>
                          {formatDate(milestone.startDate)} - {formatDate(milestone.endDate)}
                        </div>
                        <div className={`text-xs mt-1 ${isFixed ? "text-white opacity-75" : "text-gray-500"}`}>
                          {isFixed ? "Fixed" : "Flexible"}
                          {hasDependencies && (
                            <span className="ml-1">({milestone.dependencies.length} deps)</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Legend</h3>
        <div className="space-y-3">
          <div className="flex gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-16 h-8 rounded flex items-center justify-center text-white text-xs" style={{ backgroundColor: "#3b82f6", border: "2px solid #3b82f6" }}>
                Fixed
              </div>
              <span className="text-sm text-gray-700">Fixed Milestone (Solid border, colored background)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 h-8 rounded flex items-center justify-center text-blue-600 text-xs" style={{ backgroundColor: "white", border: "2px dashed #3b82f6" }}>
                Flex
              </div>
              <span className="text-sm text-gray-700">Flexible Milestone (Dashed border, white background)</span>
            </div>
          </div>
          <div className="flex gap-6 flex-wrap items-center">
            <div className="flex items-center gap-2">
              <svg width="40" height="20" className="opacity-50">
                <line x1="0" y1="10" x2="35" y2="10" stroke="#6b7280" strokeWidth="2" markerEnd="url(#legend-arrow)" />
                <defs>
                  <marker id="legend-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                    <polygon points="0 0, 10 3, 0 6" fill="#6b7280" />
                  </marker>
                </defs>
              </svg>
              <span className="text-sm text-gray-700">Dependency (gray line with arrow)</span>
            </div>
            <div className="flex items-center gap-2">
              <svg width="40" height="20" className="opacity-70">
                <line x1="0" y1="10" x2="35" y2="10" stroke="#ef4444" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#legend-arrow-blocked)" />
                <defs>
                  <marker id="legend-arrow-blocked" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                    <polygon points="0 0, 10 3, 0 6" fill="#ef4444" />
                  </marker>
                </defs>
              </svg>
              <span className="text-sm text-gray-700">Blocked Dependency (red dashed line)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-red-500 text-lg">⚠</span>
              <span className="text-sm text-gray-700">Blocked Milestone (dependencies incomplete)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 h-8 rounded border-2 ring-2 ring-red-500 ring-offset-1" style={{ backgroundColor: "#3b82f6", border: "2px solid #3b82f6" }} />
              <span className="text-sm text-gray-700">Blocking Milestone (red ring - blocking other teams)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
