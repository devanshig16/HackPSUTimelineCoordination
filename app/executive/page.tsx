"use client";

import { useMemo, useState, useEffect } from "react";
import { Milestone, TeamId } from "@/types";
import { TEAMS, TEAM_LIST } from "@/data/teams";
import {
  getBlockedMilestones,
  areDependenciesMet,
  buildDependencyGraph,
} from "@/utils/dependencies";
import {
  getSemestersFromStorage,
  getCurrentSemesterId,
  getSemesterById,
} from "@/utils/semester";

// Number of days to look ahead for upcoming milestones
const UPCOMING_DAYS = 30;

export default function ExecutiveDashboard() {
  const [milestones, setMilestones] = useState<Milestone[]>([]);

  // Load milestones from current semester
  useEffect(() => {
    const semesters = getSemestersFromStorage();
    const currentId = getCurrentSemesterId();
    const semester = currentId
      ? getSemesterById(currentId)
      : semesters.find((s) => s.status === "active") || semesters[0];
    
    if (semester) {
      setMilestones(semester.milestones);
    }
  }, []);

  // Calculate blocked milestones grouped by team
  const blockedMilestonesByTeam = useMemo(() => {
    const blockedIds = new Set(getBlockedMilestones(milestones));
    const grouped: Record<TeamId, Milestone[]> = {} as Record<
      TeamId,
      Milestone[]
    >;

    milestones
      .filter((m) => blockedIds.has(m.id))
      .forEach((milestone) => {
        if (!grouped[milestone.team]) {
          grouped[milestone.team] = [];
        }
        grouped[milestone.team].push(milestone);
      });

    return grouped;
  }, [milestones]);

  // Calculate upcoming fixed milestones
  const upcomingFixedMilestones = useMemo(() => {
    const today = new Date();
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + UPCOMING_DAYS);

    return milestones
      .filter(
        (m) =>
          m.type === "fixed" &&
          m.endDate >= today &&
          m.endDate <= futureDate
      )
      .sort((a, b) => a.endDate.getTime() - b.endDate.getTime())
      .map((m) => ({
        milestone: m,
        hasIncompletePrerequisites: !areDependenciesMet(m, milestones),
      }));
  }, [milestones]);

  // Calculate dependency risk chains
  const dependencyChains = useMemo(() => {
    const graph = buildDependencyGraph(milestones);
    const chains: Array<{
      chain: string[];
      teams: string[];
      isAtRisk: boolean;
    }> = [];

    // Find chains starting from milestones with no dependencies
    graph.forEach((node) => {
      if (node.dependsOn.length === 0 && node.blocking.length > 0) {
        // Start of a potential chain
        const chain: string[] = [node.milestone.id];
        const teams: Set<string> = new Set([node.milestone.team]);

        // Follow the blocking chain
        let current = node;
        const visited = new Set<string>();

        while (current.blocking.length > 0 && !visited.has(current.milestoneId)) {
          visited.add(current.milestoneId);

          // Take the first blocking milestone (simple chain, not full graph)
          if (current.blocking.length > 0) {
            const nextId = current.blocking[0].milestoneId;
            chain.push(nextId);
            teams.add(current.blocking[0].milestone.team);
            current = current.blocking[0];
          } else {
            break;
          }
        }

        if (chain.length >= 2) {
          // Check if chain is at risk (any incomplete milestone)
          const isAtRisk = chain.some((id) => {
            const m = milestones.find((mil) => mil.id === id);
            return m && m.status !== "complete";
          });

          chains.push({
            chain,
            teams: Array.from(teams),
            isAtRisk,
          });
        }
      }
    });

    return chains;
  }, [milestones]);

  const totalBlocked = Object.values(blockedMilestonesByTeam).reduce(
    (sum, teamMilestones) => sum + teamMilestones.length,
    0
  );

  return (
    <main className="min-h-screen p-6 md:p-8 lg:p-12 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Co-Executive Dashboard
              </h1>
              <p className="text-gray-600">
                Read-only view for decision-making and risk assessment
              </p>
            </div>
            <a
              href="/"
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              Back to Timeline
            </a>
          </div>
        </header>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <div className="text-sm font-medium text-gray-600">
              Blocked Milestones
            </div>
            <div className="text-3xl font-bold text-gray-900 mt-2">
              {totalBlocked}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="text-sm font-medium text-gray-600">
              Upcoming Fixed (Next {UPCOMING_DAYS} Days)
            </div>
            <div className="text-3xl font-bold text-gray-900 mt-2">
              {upcomingFixedMilestones.length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
            <div className="text-sm font-medium text-gray-600">
              Dependency Chains
            </div>
            <div className="text-3xl font-bold text-gray-900 mt-2">
              {dependencyChains.length}
            </div>
          </div>
        </div>

        {/* Blocked Milestones Section */}
        <section className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Blocked Milestones
          </h2>
          <p className="text-gray-600 mb-6">
            Milestones that cannot proceed due to incomplete dependencies,
            grouped by team
          </p>

          {totalBlocked === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No blocked milestones
            </div>
          ) : (
            <div className="space-y-6">
              {TEAM_LIST.map((team) => {
                const teamBlocked = blockedMilestonesByTeam[team.id] || [];
                if (teamBlocked.length === 0) return null;

                return (
                  <div key={team.id} className="border-l-4 pl-4" style={{ borderColor: team.color }}>
                    <h3
                      className="text-lg font-semibold mb-3"
                      style={{ color: team.color }}
                    >
                      {team.name} ({teamBlocked.length})
                    </h3>
                    <div className="space-y-2">
                      {teamBlocked.map((milestone) => {
                        const incompleteDeps = milestone.dependencies.filter(
                          (depId) => {
                            const dep = milestones.find((m) => m.id === depId);
                            return dep && dep.status !== "complete";
                          }
                        );

                        return (
                          <div
                            key={milestone.id}
                            className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900">
                                  {milestone.title}
                                </h4>
                                <p className="text-sm text-gray-600 mt-1">
                                  Due: {milestone.endDate.toLocaleDateString()}
                                </p>
                                <div className="mt-2 text-xs text-gray-600">
                                  <span className="font-medium">
                                    Incomplete dependencies ({incompleteDeps.length}):
                                  </span>
                                  <ul className="list-disc list-inside mt-1 ml-2">
                                    {incompleteDeps.map((depId) => {
                                      const dep = milestones.find(
                                        (m) => m.id === depId
                                      );
                                      return dep ? (
                                        <li key={depId}>
                                          {dep.title} ({TEAMS[dep.team].name})
                                        </li>
                                      ) : null;
                                    })}
                                  </ul>
                                </div>
                              </div>
                              <span className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">
                                Blocked
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Upcoming Fixed Milestones Section */}
        <section className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Upcoming Fixed Milestones (Next {UPCOMING_DAYS} Days)
          </h2>
          <p className="text-gray-600 mb-6">
            Fixed milestones with deadlines in the next {UPCOMING_DAYS} days.
            Highlighted items have incomplete prerequisites.
          </p>

          {upcomingFixedMilestones.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No upcoming fixed milestones in the next {UPCOMING_DAYS} days
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingFixedMilestones.map(({ milestone, hasIncompletePrerequisites }) => (
                <div
                  key={milestone.id}
                  className={`rounded-lg p-4 border-2 ${
                    hasIncompletePrerequisites
                      ? "bg-red-50 border-red-300"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900">
                          {milestone.title}
                        </h4>
                        <span
                          className="px-2 py-1 rounded text-xs font-medium text-white"
                          style={{
                            backgroundColor: TEAMS[milestone.team].color,
                          }}
                        >
                          {TEAMS[milestone.team].name}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Due: {milestone.endDate.toLocaleDateString()} (
                        {Math.ceil(
                          (milestone.endDate.getTime() - new Date().getTime()) /
                            (1000 * 60 * 60 * 24)
                        )}{" "}
                        days)
                      </p>
                      {hasIncompletePrerequisites && (
                        <p className="text-sm text-red-600 font-medium mt-2">
                          ⚠ Incomplete prerequisites - at risk
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 rounded text-xs font-medium ${
                        hasIncompletePrerequisites
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {hasIncompletePrerequisites ? "At Risk" : "On Track"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dependency Risk Chains Section */}
        <section className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Dependency Risk Chains
          </h2>
          <p className="text-gray-600 mb-6">
            Critical dependency paths that could cause cascading delays if not
            managed
          </p>

          {dependencyChains.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No dependency chains identified
            </div>
          ) : (
            <div className="space-y-6">
              {dependencyChains.map((chainData, idx) => (
                <div
                  key={idx}
                  className={`border-l-4 rounded-lg p-4 ${
                    chainData.isAtRisk
                      ? "bg-red-50 border-red-500"
                      : "bg-gray-50 border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3
                      className={`font-semibold ${
                        chainData.isAtRisk ? "text-red-700" : "text-gray-700"
                      }`}
                    >
                      Chain {idx + 1}
                      {chainData.isAtRisk && (
                        <span className="ml-2 text-red-600">⚠ At Risk</span>
                      )}
                    </h3>
                    <span className="text-xs text-gray-600">
                      {chainData.teams.length} team(s): {chainData.teams.map((teamId) => TEAMS[teamId as TeamId].name).join(", ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {chainData.chain.map((milestoneId, chainIdx) => {
                      const milestone = milestones.find(
                        (m) => m.id === milestoneId
                      );
                      if (!milestone) return null;

                      const isComplete = milestone.status === "complete";
                      const team = TEAMS[milestone.team];

                      return (
                        <div key={milestoneId} className="flex items-center gap-2">
                          <div
                            className={`px-3 py-2 rounded-lg border-2 ${
                              isComplete
                                ? "bg-green-100 border-green-300"
                                : "bg-white border-gray-300"
                            }`}
                          >
                            <div
                              className="text-xs font-medium"
                              style={{ color: team.color }}
                            >
                              {team.name}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 mt-1">
                              {milestone.title}
                            </div>
                            <div
                              className={`text-xs mt-1 ${
                                isComplete
                                  ? "text-green-700"
                                  : "text-gray-600"
                              }`}
                            >
                              {milestone.status === "complete"
                                ? "✓ Complete"
                                : milestone.status}
                            </div>
                          </div>
                          {chainIdx < chainData.chain.length - 1 && (
                            <span className="text-gray-400 font-bold">
                              →
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

