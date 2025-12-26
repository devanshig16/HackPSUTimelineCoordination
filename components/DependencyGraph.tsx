"use client";

import { Milestone, Team, TeamId } from "@/types";
import { buildDependencyGraph } from "@/utils/dependencies";
import { useMemo } from "react";

interface DependencyGraphProps {
  milestones: Milestone[];
  teams: Record<TeamId, Team>;
}

export default function DependencyGraph({
  milestones,
  teams,
}: DependencyGraphProps) {
  const dependencyNodes = useMemo(
    () => buildDependencyGraph(milestones),
    [milestones]
  );

  const getStatusColor = (status: Milestone["status"]) => {
    switch (status) {
      case "complete":
        return "bg-green-500";
      case "in_progress":
        return "bg-blue-500";
      case "blocked":
        return "bg-red-500";
      default:
        return "bg-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Dependency Graph</h2>
      
      <div className="bg-gray-50 rounded-lg p-6">
        <p className="text-sm text-gray-600 mb-4">
          This graph shows how milestones depend on each other. Arrows point from dependencies to dependents.
        </p>

        {/* Legend */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span className="text-sm">Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span className="text-sm">In Progress</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gray-400" />
            <span className="text-sm">Not Started</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-red-500" />
            <span className="text-sm">Blocked</span>
          </div>
        </div>

        {/* Dependency Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dependencyNodes.map((node) => (
            <div
              key={node.milestoneId}
              className="bg-white border-2 rounded-lg p-4 shadow-sm"
              style={{
                borderColor: teams[node.milestone.team].color,
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-sm flex-1">
                  {node.milestone.title}
                </h3>
                <div
                  className={`w-3 h-3 rounded-full ${getStatusColor(
                    node.milestone.status
                  )}`}
                />
              </div>

              <div
                className="text-xs px-2 py-1 rounded inline-block mb-2 text-white"
                style={{ backgroundColor: teams[node.milestone.team].color }}
              >
                {teams[node.milestone.team].name}
              </div>

              {node.dependsOn.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="text-xs font-medium text-gray-600 mb-1">
                    Depends on:
                  </div>
                  <div className="space-y-1">
                    {node.dependsOn.map((dep) => (
                      <div
                        key={dep.milestoneId}
                        className="text-xs text-gray-700 flex items-center gap-1"
                      >
                        <span>→</span>
                        <span>{dep.milestone.title}</span>
                        <div
                          className={`w-2 h-2 rounded-full ${getStatusColor(
                            dep.milestone.status
                          )}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {node.blocking.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="text-xs font-medium text-gray-600 mb-1">
                    Blocks:
                  </div>
                  <div className="space-y-1">
                    {node.blocking.map((blocked) => (
                      <div
                        key={blocked.milestoneId}
                        className="text-xs text-gray-700 flex items-center gap-1"
                      >
                        <span>←</span>
                        <span>{blocked.milestone.title}</span>
                        <div
                          className={`w-2 h-2 rounded-full ${getStatusColor(
                            blocked.milestone.status
                          )}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {node.dependsOn.length === 0 && (
                <div className="mt-2 text-xs text-green-600 font-medium">
                  ✓ No dependencies
                </div>
              )}
            </div>
          ))}
        </div>

        {dependencyNodes.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No milestones to display dependencies for.
          </div>
        )}
      </div>
    </div>
  );
}

