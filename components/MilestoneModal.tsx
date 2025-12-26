"use client";

import { useState, useEffect } from "react";
import { Milestone, TeamId, Team } from "@/types";
import { TEAM_LIST, TEAMS } from "@/data/teams";
import { validateMilestoneDates } from "@/utils/validation";

interface MilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (milestone: Omit<Milestone, "id" | "status">) => void;
  existingMilestones: Milestone[];
  editingMilestone?: Milestone | null;
}

export default function MilestoneModal({
  isOpen,
  onClose,
  onSave,
  existingMilestones,
  editingMilestone,
}: MilestoneModalProps) {
  const [title, setTitle] = useState("");
  const [team, setTeam] = useState<TeamId>("co-executive");
  const [type, setType] = useState<"fixed" | "flexible">("fixed");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [overlappingMilestones, setOverlappingMilestones] = useState<
    Milestone[]
  >([]);

  // Initialize form when editing
  useEffect(() => {
    if (editingMilestone) {
      setTitle(editingMilestone.title);
      setTeam(editingMilestone.team);
      setType(editingMilestone.type);
      setStartDate(editingMilestone.startDate.toISOString().split("T")[0]);
      setEndDate(editingMilestone.endDate.toISOString().split("T")[0]);
      setDependencies(editingMilestone.dependencies);
    } else {
      // Reset form for new milestone
      setTitle("");
      setTeam("co-executive");
      setType("fixed");
      setStartDate("");
      setEndDate("");
      setDependencies([]);
    }
    setValidationError(null);
    setOverlappingMilestones([]);
  }, [editingMilestone, isOpen]);

  // Validate dates when they change
  useEffect(() => {
    if (startDate && endDate && title && team) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (start < end) {
        const validation = validateMilestoneDates(
          {
            id: editingMilestone?.id,
            team,
            type,
            startDate: start,
            endDate: end,
          },
          existingMilestones
        );

        setValidationError(validation.error || null);
        setOverlappingMilestones(validation.overlappingMilestones);
      } else {
        setValidationError("End date must be after start date");
        setOverlappingMilestones([]);
      }
    } else {
      setValidationError(null);
      setOverlappingMilestones([]);
    }
  }, [startDate, endDate, team, type, title, existingMilestones, editingMilestone?.id]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setValidationError("Title is required");
      return;
    }

    if (!startDate || !endDate) {
      setValidationError("Both start and end dates are required");
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const validation = validateMilestoneDates(
      {
        id: editingMilestone?.id,
        team,
        type,
        startDate: start,
        endDate: end,
      },
      existingMilestones
    );

    if (!validation.isValid) {
      setValidationError(validation.error || "Invalid milestone dates");
      return;
    }

    onSave({
      title: title.trim(),
      team,
      type,
      startDate: start,
      endDate: end,
      dependencies,
    });

    onClose();
  };

  const handleClose = () => {
    setValidationError(null);
    setOverlappingMilestones([]);
    onClose();
  };

  const availableMilestonesForDependencies = existingMilestones.filter(
    (m) => m.id !== editingMilestone?.id
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[75vh] flex flex-col">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-900">
            {editingMilestone ? "Edit Milestone" : "Create Milestone"}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold leading-none w-6 h-6 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <form onSubmit={handleSubmit} id="milestone-form" className="space-y-3">
            {/* Title - Full Width */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
                placeholder="Enter milestone title"
              />
            </div>

            {/* Team and Type in Row */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Team *
                </label>
                <select
                  value={team}
                  onChange={(e) => setTeam(e.target.value as TeamId)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                >
                  {TEAM_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Type *
                </label>
                <div className="flex gap-2">
                  <label className="flex items-center text-xs">
                    <input
                      type="radio"
                      value="fixed"
                      checked={type === "fixed"}
                      onChange={(e) => setType(e.target.value as "fixed")}
                      className="mr-1"
                    />
                    <span>Fixed</span>
                  </label>
                  <label className="flex items-center text-xs">
                    <input
                      type="radio"
                      value="flexible"
                      checked={type === "flexible"}
                      onChange={(e) => setType(e.target.value as "flexible")}
                      className="mr-1"
                    />
                    <span>Flexible</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-0.5">
                  End Date *
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
            </div>

            {/* Validation Error */}
            {validationError && (
              <div className="bg-red-50 border border-red-200 rounded-md p-2">
                <div className="flex items-start">
                  <span className="text-red-600 text-sm mr-1.5">⚠</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-red-800">
                      {validationError}
                    </p>
                    {overlappingMilestones.length > 0 && (
                      <ul className="mt-1 list-disc list-inside text-xs text-red-700 space-y-0.5">
                        {overlappingMilestones.map((m) => (
                          <li key={m.id} className="truncate">
                            {m.title} ({m.startDate.toLocaleDateString()} -{" "}
                            {m.endDate.toLocaleDateString()})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Dependencies (Optional) */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Dependencies (Optional)
              </label>
              <div className="space-y-1 max-h-20 overflow-y-auto border border-gray-200 rounded-md p-1.5 text-xs">
                {availableMilestonesForDependencies.length === 0 ? (
                  <p className="text-xs text-gray-500 py-0.5">
                    No other milestones available
                  </p>
                ) : (
                  availableMilestonesForDependencies.map((m) => (
                    <label key={m.id} className="flex items-center py-0.5 cursor-pointer hover:bg-gray-50 rounded px-1">
                      <input
                        type="checkbox"
                        checked={dependencies.includes(m.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDependencies([...dependencies, m.id]);
                          } else {
                            setDependencies(
                              dependencies.filter((id) => id !== m.id)
                            );
                          }
                        }}
                        className="mr-1.5"
                      />
                      <span className="text-xs flex-1 truncate">{m.title}</span>
                      <span
                        className="ml-1.5 px-1 py-0.5 text-xs rounded flex-shrink-0"
                        style={{
                          backgroundColor: `${TEAMS[m.team].color}20`,
                          color: TEAMS[m.team].color,
                        }}
                      >
                        {TEAMS[m.team].name}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

          </form>
        </div>

        {/* Fixed Footer with Buttons */}
        <div className="flex justify-end gap-2 px-4 py-2.5 border-t border-gray-200 bg-gray-50 flex-shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="px-3 py-1.5 text-xs text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="milestone-form"
            disabled={!!validationError}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors font-medium ${
              validationError
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-primary-600 text-white hover:bg-primary-700"
            }`}
          >
            {editingMilestone ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}

