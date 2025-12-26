"use client";

import { useState, useEffect } from "react";
import { Task, TaskStatus } from "@/types/task";
import { TeamId } from "@/types";

interface TaskModalProps {
  isOpen: boolean;
  task: Task | null;
  onClose: () => void;
  onSave: (task: Omit<Task, "id">) => void;
  onDelete?: (taskId: string) => void;
  teams: { id: TeamId; name: string }[];
  allTasks?: Task[]; // All tasks for dependency selection
  currentUserTeam?: TeamId; // Current user's team (for permission checks)
}

export default function TaskModal({
  isOpen,
  task,
  onClose,
  onSave,
  onDelete,
  teams,
  allTasks = [],
  currentUserTeam = "co-executive", // Default to co-exec for now
}: TaskModalProps) {
  if (!isOpen) return null;

  const [title, setTitle] = useState(task?.title || "");
  const [teamId, setTeamId] = useState<TeamId>(task?.teamId || teams[0]?.id || "logistics");
  const [startDate, setStartDate] = useState(
    task?.startDate ? new Date(task.startDate).toISOString().split("T")[0] : ""
  );
  const [endDate, setEndDate] = useState(
    task?.endDate ? new Date(task.endDate).toISOString().split("T")[0] : ""
  );
  const [status, setStatus] = useState<TaskStatus>(task?.status || "planned");
  const [notes, setNotes] = useState(task?.notes || "");
  const [isLocked, setIsLocked] = useState(task?.isLocked || false);
  const [dependsOn, setDependsOn] = useState<string[]>(task?.dependsOn || []);
  
  const isCoExec = currentUserTeam === "co-executive";
  const canEditLocked = isCoExec || task?.createdBy === currentUserTeam;

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setTeamId(task.teamId);
      setStartDate(new Date(task.startDate).toISOString().split("T")[0]);
      setEndDate(new Date(task.endDate).toISOString().split("T")[0]);
      setStatus(task.status);
      setNotes(task.notes || "");
      setIsLocked(task.isLocked || false);
      setDependsOn(task.dependsOn || []);
    } else {
      // Reset for new task
      setTitle("");
      setTeamId(teams[0]?.id || "logistics");
      const today = new Date().toISOString().split("T")[0];
      setStartDate(today);
      setEndDate(today);
      setStatus("planned");
      setNotes("");
      setIsLocked(false);
      setDependsOn([]);
    }
  }, [task, teams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      alert("Please enter a task title");
      return;
    }

    if (!startDate || !endDate) {
      alert("Please select start and end dates");
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      alert("End date must be after or equal to start date");
      return;
    }

    onSave({
      teamId,
      title: title.trim(),
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      status,
      notes: notes.trim() || undefined,
      isLocked: isLocked || undefined,
      dependsOn: dependsOn.length > 0 ? dependsOn : undefined,
      createdBy: task?.createdBy || currentUserTeam,
    });

    onClose();
  };

  const availableDependencyTasks = allTasks.filter(
    (t) => t.id !== task?.id && t.status !== "completed"
  );

  const toggleDependency = (taskId: string) => {
    setDependsOn((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  };

  const handleDelete = () => {
    if (task && onDelete && confirm("Are you sure you want to delete this task?")) {
      onDelete(task.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[75vh] flex flex-col">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-900">
            {task ? "Edit Task" : "Create Task"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none w-6 h-6 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <form onSubmit={handleSubmit} id="task-form" className="space-y-3">
            {/* Title and Team in Row */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Task title"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">Team *</label>
                <select
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value as TeamId)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dates and Status in Row */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Start *
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  disabled={isLocked && !canEditLocked}
                  className={`w-full px-2 py-1.5 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isLocked && !canEditLocked ? "bg-gray-100 cursor-not-allowed" : ""
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">End *</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={isLocked && !canEditLocked}
                  className={`w-full px-2 py-1.5 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isLocked && !canEditLocked ? "bg-gray-100 cursor-not-allowed" : ""
                  }`}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">Status *</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            
            {isLocked && !canEditLocked && (
              <div className="text-xs text-amber-600 bg-amber-50 p-1.5 rounded border border-amber-200">
                ⚠️ Fixed dates - contact Co-Exec to modify
              </div>
            )}

            {/* Notes - Smaller */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Optional notes..."
              />
            </div>

            {/* Locked Task Option */}
            {isCoExec && (
              <div className="border-t pt-2">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="isLocked"
                    checked={isLocked}
                    onChange={(e) => setIsLocked(e.target.checked)}
                    className="w-3.5 h-3.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-xs font-medium text-gray-700">
                    🔒 Fixed Date (Cannot Be Changed)
                  </span>
                </label>
              </div>
            )}

            {/* Dependencies Section */}
            <div className="border-t pt-2">
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Dependencies (Optional)
              </label>
              {availableDependencyTasks.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-1">No other tasks available.</p>
              ) : (
                <div className="max-h-20 overflow-y-auto border border-gray-200 rounded-md p-1.5 space-y-1">
                  {availableDependencyTasks.map((depTask) => {
                    const team = teams.find((t) => t.id === depTask.teamId);
                    return (
                      <div
                        key={depTask.id}
                        className="flex items-center gap-1.5 p-1 hover:bg-gray-50 rounded cursor-pointer"
                        onClick={() => toggleDependency(depTask.id)}
                      >
                        <input
                          type="checkbox"
                          checked={dependsOn.includes(depTask.id)}
                          onChange={() => toggleDependency(depTask.id)}
                          className="w-3.5 h-3.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 flex-shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium text-gray-700 truncate">
                            {depTask.title}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {team?.name} • {new Date(depTask.startDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {dependsOn.length > 0 && (
                <div className="mt-1.5 p-1.5 bg-blue-50 border border-blue-200 rounded-md">
                  <div className="text-xs font-medium text-blue-800 mb-0.5">
                    Depends on {dependsOn.length} task(s)
                  </div>
                </div>
              )}
            </div>

          </form>
        </div>

        {/* Fixed Footer with Buttons */}
        <div className="flex justify-end gap-2 px-4 py-2.5 border-t border-gray-200 bg-gray-50 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          {task && onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-md hover:bg-red-700 font-medium transition-colors"
            >
              Delete
            </button>
          )}
          <button
            type="submit"
            form="task-form"
            className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium transition-colors"
          >
            {task ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}

