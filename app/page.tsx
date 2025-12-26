"use client";

import { useState, useEffect, useMemo } from "react";
import { Milestone, TeamId } from "@/types";
import { TEAMS, TEAM_LIST } from "@/data/teams";
import TeamSelector from "@/components/TeamSelector";
import GanttTimeline from "@/components/GanttTimeline";
import TaskModal from "@/components/TaskModal";
import MilestoneList from "@/components/MilestoneList";
import DependencyGraph from "@/components/DependencyGraph";
import MilestoneModal from "@/components/MilestoneModal";
import NotificationPanel from "@/components/NotificationPanel";
import { milestonesToTasks, taskToMilestone, taskUpdatesToMilestoneUpdates } from "@/utils/milestoneTaskConverter";
import { Task } from "@/types/task";
import {
  getBlockedMilestones,
  getAvailableMilestones,
} from "@/utils/dependencies";
import {
  generateNotifications,
} from "@/utils/notifications";
import { Notification } from "@/types/notifications";
import { Semester } from "@/types/semester";
import {
  getSemestersFromStorage,
  updateSemesterMilestones,
  getCurrentSemesterId,
  setCurrentSemesterId,
  getSemesterById,
  markSemesterAsCompleted,
  addSemester,
} from "@/utils/semester";
import SemesterSelector from "@/components/SemesterSelector";

export default function Home() {
  const [selectedTeams, setSelectedTeams] = useState<Set<TeamId>>(
    new Set(TEAM_LIST.map((t) => t.id))
  );
  const [currentSemester, setCurrentSemester] = useState<Semester | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [viewMode, setViewMode] = useState<"timeline" | "list" | "dependencies">("timeline");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(new Set());
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<Set<string>>(new Set());

  // Initialize semester on mount
  useEffect(() => {
    const semesters = getSemestersFromStorage();
    if (semesters.length === 0) {
      // Create empty default semester if none exist
      const today = new Date();
      const defaultSemester = {
        id: `semester_${Date.now()}`,
        name: `${today.toLocaleDateString("en-US", { month: "long", year: "numeric" })} Semester`,
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: new Date(today.getFullYear(), today.getMonth() + 3, 0),
        status: "active" as const,
        milestones: [], // Start with empty milestones
      };
      addSemester(defaultSemester);
      setCurrentSemester(defaultSemester);
      setMilestones([]);
      setCurrentSemesterId(defaultSemester.id);
    } else {
      const currentId = getCurrentSemesterId();
      const semester = currentId
        ? getSemesterById(currentId)
        : semesters.find((s) => s.status === "active") || semesters[0];
      if (semester) {
        setCurrentSemester(semester);
        setMilestones(semester.milestones);
        if (!currentId) {
          setCurrentSemesterId(semester.id);
        }
      }
    }
  }, []);

  // Handle semester change
  const handleSemesterChange = (semester: Semester) => {
    setCurrentSemester(semester);
    setMilestones(semester.milestones);
    setCurrentSemesterId(semester.id);
  };

  // Filter milestones by selected teams
  const filteredMilestones = milestones.filter((m) =>
    selectedTeams.has(m.team)
  );

  const blockedMilestoneIds = new Set(getBlockedMilestones(milestones));
  const availableMilestones = getAvailableMilestones(milestones);

  // Generate and filter notifications
  const allNotifications = useMemo(() => {
    return generateNotifications(milestones).filter(
      (n) => !dismissedNotificationIds.has(n.id)
    );
  }, [milestones, dismissedNotificationIds]);

  const displayedNotifications = useMemo(() => {
    return allNotifications.map((n) => ({
      ...n,
      read: readNotificationIds.has(n.id),
    }));
  }, [allNotifications, readNotificationIds]);

  // Update notifications when milestones change
  useEffect(() => {
    // Notifications are generated in the useMemo above
    // This effect ensures they're updated when milestones change
  }, [milestones]);

  const updateMilestoneStatus = (
    milestoneId: string,
    status: Milestone["status"]
  ) => {
    // Phase 8: Cannot update status in completed semesters
    if (currentSemester?.status === "completed") {
      alert("Cannot update milestones in a completed semester");
      return;
    }

    const milestone = milestones.find((m) => m.id === milestoneId);
    if (!milestone) return;

    // Phase 5: Enforce status update rules
    // Status can only be updated if all dependencies are complete (except for blocked status)
    if (status !== "blocked" && status !== milestone.status) {
      const dependenciesMet = milestone.dependencies.every((depId) => {
        const dep = milestones.find((m) => m.id === depId);
        return dep?.status === "complete";
      });

      if (!dependenciesMet && milestone.dependencies.length > 0) {
        alert("Cannot update status: dependencies are not complete");
        return;
      }
    }

    // Phase 5: Update milestone status
    setMilestones((prev) => {
      const updated = prev.map((m) =>
        m.id === milestoneId ? { ...m, status } : m
      );

      // Phase 5: If a dependency becomes incomplete, downstream milestones automatically switch to blocked
      // Check all milestones that depend on this one
      const blockingMilestones = updated.filter((m) =>
        m.dependencies.includes(milestoneId)
      );

      // If this milestone's status changed to something other than "complete",
      // check if downstream milestones should be blocked
      if (status !== "complete") {
        blockingMilestones.forEach((blockedMilestone) => {
          // Check if the blocked milestone's dependencies are still met
          const allDepsMet = blockedMilestone.dependencies.every((depId) => {
            const dep = updated.find((m) => m.id === depId);
            return dep?.status === "complete";
          });

          if (!allDepsMet) {
            // Find and update the blocked milestone to "blocked" status
            const index = updated.findIndex((m) => m.id === blockedMilestone.id);
            if (index !== -1 && updated[index].status !== "blocked") {
              updated[index] = { ...updated[index], status: "blocked" };
            }
          }
        });
      } else if (status === "complete") {
        // If this milestone became complete, check if previously blocked milestones can be unblocked
        blockingMilestones.forEach((blockedMilestone) => {
          // Check if all dependencies are now met
          const allDepsMet = blockedMilestone.dependencies.every((depId) => {
            const dep = updated.find((m) => m.id === depId);
            return dep?.status === "complete";
          });

          if (allDepsMet && blockedMilestone.status === "blocked") {
            // Unblock: change from "blocked" to "not_started"
            const index = updated.findIndex((m) => m.id === blockedMilestone.id);
            if (index !== -1) {
              updated[index] = { ...updated[index], status: "not_started" };
            }
          }
        });
      }

      // Save to current semester
      if (currentSemester) {
        updateSemesterMilestones(currentSemester.id, updated);
        const updatedSemester = { ...currentSemester, milestones: updated };
        setCurrentSemester(updatedSemester);
      }
      return updated;
    });
  };

  const handleCreateMilestone = () => {
    if (currentSemester?.status === "completed") {
      alert("Cannot create milestones in a completed semester");
      return;
    }
    setEditingMilestone(null);
    setIsModalOpen(true);
  };

  const handleEditMilestone = (milestone: Milestone) => {
    if (currentSemester?.status === "completed") {
      alert("Cannot edit milestones in a completed semester");
      return;
    }
    setEditingMilestone(milestone);
    setIsModalOpen(true);
  };

  const handleSaveMilestone = (milestoneData: Omit<Milestone, "id" | "status">) => {
    // Phase 8: Cannot save milestones in completed semesters
    if (currentSemester?.status === "completed") {
      alert("Cannot save milestones in a completed semester");
      return;
    }

    if (editingMilestone) {
      // Update existing milestone
      setMilestones((prev) => {
        const updated = prev.map((m) =>
          m.id === editingMilestone.id
            ? { ...m, ...milestoneData }
            : m
        );
        // Save to current semester
        if (currentSemester) {
          updateSemesterMilestones(currentSemester.id, updated);
          const updatedSemester = { ...currentSemester, milestones: updated };
          setCurrentSemester(updatedSemester);
        }
        return updated;
      });
    } else {
      // Create new milestone
      const newMilestone: Milestone = {
        ...milestoneData,
        id: `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        status: "not_started",
      };
      setMilestones((prev) => {
        const updated = [...prev, newMilestone];
        // Save to current semester
        if (currentSemester) {
          updateSemesterMilestones(currentSemester.id, updated);
          const updatedSemester = { ...currentSemester, milestones: updated };
          setCurrentSemester(updatedSemester);
        }
        return updated;
      });
    }
    setIsModalOpen(false);
    setEditingMilestone(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMilestone(null);
  };

  const handleMarkNotificationAsRead = (notificationId: string) => {
    setReadNotificationIds((prev) => new Set(prev).add(notificationId));
  };

  const handleMarkAllNotificationsAsRead = () => {
    setReadNotificationIds(
      new Set(allNotifications.map((n) => n.id))
    );
  };

  const handleDismissNotification = (notificationId: string) => {
    setDismissedNotificationIds((prev) => new Set(prev).add(notificationId));
  };

  return (
    <main className="min-h-screen p-6 md:p-8 lg:p-12 bg-gradient-to-br from-gray-50 via-white to-gray-50">
      <div className={viewMode === "timeline" ? "w-full" : "max-w-7xl mx-auto"}>
        {/* Header */}
        <header className="mb-10">
          <h1 className="text-5xl font-extrabold text-gray-900 mb-3 tracking-tight">
            HackPSU Timeline Coordination
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Dependency-aware timeline for semester coordination across teams
          </p>
        </header>

        {/* Semester Selector */}
        {currentSemester && (
          <SemesterSelector
            currentSemester={currentSemester}
            onSemesterChange={handleSemesterChange}
            isReadOnly={currentSemester.status === "completed"}
          />
        )}

        {/* Team Selector */}
        <div className="mb-8">
          <TeamSelector
            teams={TEAM_LIST}
            selectedTeams={selectedTeams}
            onToggleTeam={(teamId) => {
              const newSelected = new Set(selectedTeams);
              if (newSelected.has(teamId)) {
                newSelected.delete(teamId);
              } else {
                newSelected.add(teamId);
              }
              setSelectedTeams(newSelected);
            }}
          />
        </div>

        {/* Actions Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-3 items-center flex-wrap">
            <a
              href="/executive"
              className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-all text-sm shadow-sm hover:shadow"
              title="Co-Executive Dashboard"
            >
              Executive Dashboard
            </a>
            {currentSemester && currentSemester.status === "active" && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Mark this semester as completed? This will make it read-only."
                    )
                  ) {
                    markSemesterAsCompleted(currentSemester.id);
                    const updated = { ...currentSemester, status: "completed" as const };
                    setCurrentSemester(updated);
                  }
                }}
                className="px-5 py-2.5 bg-yellow-100 text-yellow-700 rounded-lg font-semibold hover:bg-yellow-200 transition-all text-sm shadow-sm hover:shadow"
                title="Mark semester as completed"
              >
                Complete Semester
              </button>
            )}
            <NotificationPanel
              notifications={displayedNotifications}
              onMarkAsRead={handleMarkNotificationAsRead}
              onMarkAllAsRead={handleMarkAllNotificationsAsRead}
              onDismiss={handleDismissNotification}
            />
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setViewMode("timeline")}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow ${
                viewMode === "timeline"
                  ? "bg-primary-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300"
              }`}
            >
              Timeline View
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow ${
                viewMode === "list"
                  ? "bg-primary-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300"
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode("dependencies")}
              className={`px-5 py-2.5 rounded-lg font-semibold transition-all shadow-sm hover:shadow ${
                viewMode === "dependencies"
                  ? "bg-primary-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300"
              }`}
            >
              Dependencies
            </button>
            {currentSemester && currentSemester.status === "active" && (
              <button
                onClick={handleCreateMilestone}
                className="px-5 py-2.5 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-all flex items-center gap-2 shadow-md hover:shadow-lg"
              >
                <span className="text-lg">+</span>
                <span>Create Milestone</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Summary */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500 hover:shadow-lg transition-shadow">
            <div className="text-sm font-semibold text-gray-600 mb-2">Total Milestones</div>
            <div className="text-3xl font-extrabold text-gray-900">
              {filteredMilestones.length}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500 hover:shadow-lg transition-shadow">
            <div className="text-sm font-semibold text-gray-600 mb-2">Available to Start</div>
            <div className="text-3xl font-extrabold text-gray-900">
              {availableMilestones.filter((m) => selectedTeams.has(m.team)).length}
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-red-500 hover:shadow-lg transition-shadow">
            <div className="text-sm font-semibold text-gray-600 mb-2">Blocked</div>
            <div className="text-3xl font-extrabold text-gray-900">
              {filteredMilestones.filter((m) => blockedMilestoneIds.has(m.id)).length}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className={`bg-white rounded-xl shadow-lg ${viewMode === "timeline" ? "p-0 overflow-hidden" : "p-8"}`}>
          {viewMode === "timeline" && (
            <div className="w-full" style={{ height: "800px" }}>
              <GanttTimeline
                tasks={milestonesToTasks(filteredMilestones)}
                teams={TEAM_LIST}
                onTaskCreate={(taskData) => {
                  const newMilestone: Milestone = {
                    ...taskToMilestone(taskData),
                    id: `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    status: "not_started",
                  };
                  handleSaveMilestone(newMilestone);
                  // Return as Task for the component
                  return {
                    ...taskData,
                    id: newMilestone.id,
                  } as Task;
                }}
                onTaskUpdate={(taskId, updates) => {
                  const milestone = milestones.find((m) => m.id === taskId);
                  if (!milestone) return;
                  
                  const milestoneUpdates = taskUpdatesToMilestoneUpdates(updates);
                  const updatedMilestone: Milestone = {
                    ...milestone,
                    ...milestoneUpdates,
                  };
                  
                  handleSaveMilestone(updatedMilestone);
                }}
                onTaskDelete={(taskId) => {
                  // Find and remove the milestone
                  const milestone = milestones.find((m) => m.id === taskId);
                  if (milestone && currentSemester?.status === "active") {
                    setMilestones((prev) => {
                      const updated = prev.filter((m) => m.id !== taskId);
                      if (currentSemester) {
                        updateSemesterMilestones(currentSemester.id, updated);
                        const updatedSemester = { ...currentSemester, milestones: updated };
                        setCurrentSemester(updatedSemester);
                      }
                      return updated;
                    });
                  }
                }}
                onTaskClick={(task) => {
                  setSelectedTask(task);
                  setIsTaskModalOpen(true);
                }}
              />
            </div>
          )}
          {viewMode === "list" && (
            <MilestoneList
              milestones={filteredMilestones}
              teams={TEAMS}
              blockedMilestoneIds={blockedMilestoneIds}
              onUpdateStatus={updateMilestoneStatus}
              onEdit={currentSemester?.status === "active" ? handleEditMilestone : undefined}
              isReadOnly={currentSemester?.status === "completed"}
            />
          )}
          {viewMode === "dependencies" && (
            <DependencyGraph
              milestones={filteredMilestones}
              teams={TEAMS}
            />
          )}
        </div>
      </div>

      {/* Milestone Modal - Only show for active semesters */}
      {currentSemester && currentSemester.status === "active" && (
        <>
          <MilestoneModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            onSave={handleSaveMilestone}
            existingMilestones={milestones}
            editingMilestone={editingMilestone}
          />
          <TaskModal
            isOpen={isTaskModalOpen}
            task={selectedTask}
            onClose={() => {
              setIsTaskModalOpen(false);
              setSelectedTask(null);
            }}
            onSave={(taskData) => {
              if (selectedTask) {
                // Update existing milestone
                const milestone = milestones.find((m) => m.id === selectedTask.id);
                if (milestone) {
                  const milestoneUpdates = taskUpdatesToMilestoneUpdates(taskData);
                  const updatedMilestone: Milestone = {
                    ...milestone,
                    ...milestoneUpdates,
                  };
                  handleSaveMilestone(updatedMilestone);
                }
              } else {
                // Create new milestone
                const newMilestone: Milestone = {
                  ...taskToMilestone(taskData),
                  id: `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                  status: "not_started",
                };
                handleSaveMilestone(newMilestone);
              }
              setIsTaskModalOpen(false);
              setSelectedTask(null);
            }}
            onDelete={(taskId) => {
              const milestone = milestones.find((m) => m.id === taskId);
              if (milestone && currentSemester?.status === "active") {
                setMilestones((prev) => {
                  const updated = prev.filter((m) => m.id !== taskId);
                  if (currentSemester) {
                    updateSemesterMilestones(currentSemester.id, updated);
                    const updatedSemester = { ...currentSemester, milestones: updated };
                    setCurrentSemester(updatedSemester);
                  }
                  return updated;
                });
              }
              setIsTaskModalOpen(false);
              setSelectedTask(null);
            }}
            teams={TEAM_LIST}
            allTasks={milestonesToTasks(milestones)}
            currentUserTeam="co-executive"
          />
        </>
      )}
    </main>
  );
}

