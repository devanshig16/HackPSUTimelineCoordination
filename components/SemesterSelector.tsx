"use client";

import { useState, useEffect } from "react";
import { Semester } from "@/types/semester";
import {
  getSemestersFromStorage,
  createSemester,
  addSemester,
  setCurrentSemesterId,
  getCurrentSemesterId,
} from "@/utils/semester";

interface SemesterSelectorProps {
  currentSemester: Semester | null;
  onSemesterChange: (semester: Semester) => void;
  isReadOnly?: boolean;
}

export default function SemesterSelector({
  currentSemester,
  onSemesterChange,
  isReadOnly = false,
}: SemesterSelectorProps) {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSemesterName, setNewSemesterName] = useState("");
  const [newStartDate, setNewStartDate] = useState("");
  const [newEndDate, setNewEndDate] = useState("");

  useEffect(() => {
    const loaded = getSemestersFromStorage();
    setSemesters(loaded);

    // If no current semester is set, try to load from storage
    if (!currentSemester && loaded.length > 0) {
      const currentId = getCurrentSemesterId();
      const semester = currentId
        ? loaded.find((s) => s.id === currentId)
        : loaded[0];
      if (semester) {
        onSemesterChange(semester);
      }
    }
  }, [currentSemester, onSemesterChange]);

  const handleSemesterSelect = (semesterId: string) => {
    const semester = semesters.find((s) => s.id === semesterId);
    if (semester) {
      setCurrentSemesterId(semester.id);
      onSemesterChange(semester);
    }
  };

  const handleCreateSemester = () => {
    if (!newSemesterName || !newStartDate || !newEndDate) {
      alert("Please fill in all fields");
      return;
    }

    const startDate = new Date(newStartDate);
    const endDate = new Date(newEndDate);

    if (startDate >= endDate) {
      alert("End date must be after start date");
      return;
    }

    const newSemester = createSemester(newSemesterName, startDate, endDate);
    addSemester(newSemester);
    const updated = getSemestersFromStorage();
    setSemesters(updated);
    setCurrentSemesterId(newSemester.id);
    onSemesterChange(newSemester);
    setShowCreateModal(false);
    setNewSemesterName("");
    setNewStartDate("");
    setNewEndDate("");
  };

  // Sort semesters: active first, then by start date descending
  const sortedSemesters = [...semesters].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "active" ? -1 : 1;
    }
    return b.startDate.getTime() - a.startDate.getTime();
  });

  return (
    <>
      <div className="bg-white rounded-xl shadow-md p-5 mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-1 flex-wrap">
            <label className="text-sm font-bold text-gray-700">
              Current Semester:
            </label>
            <select
              value={currentSemester?.id || ""}
              onChange={(e) => handleSemesterSelect(e.target.value)}
              className="px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 flex-1 max-w-xs font-semibold bg-white shadow-sm"
            >
              {sortedSemesters.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.name} ({semester.status === "completed" ? "Completed" : "Active"})
                </option>
              ))}
            </select>
            {currentSemester && (
              <span
                className={`px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm ${
                  currentSemester.status === "completed"
                    ? "bg-gray-200 text-gray-700 border-2 border-gray-300"
                    : "bg-green-100 text-green-700 border-2 border-green-300"
                }`}
              >
                {currentSemester.status === "completed" ? "Read-Only" : "Active"}
              </span>
            )}
          </div>
          {!isReadOnly && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-5 py-2.5 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-all text-sm shadow-md hover:shadow-lg"
            >
              + New Semester
            </button>
          )}
        </div>
      </div>

      {/* Create Semester Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-8">
            <h2 className="text-2xl font-extrabold text-gray-900 mb-6">
              Create New Semester
            </h2>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Semester Name *
                </label>
                <input
                  type="text"
                  value={newSemesterName}
                  onChange={(e) => setNewSemesterName(e.target.value)}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-medium shadow-sm"
                  placeholder="e.g., Fall 2025, Spring 2026"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-medium shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  End Date *
                </label>
                <input
                  type="date"
                  value={newEndDate}
                  onChange={(e) => setNewEndDate(e.target.value)}
                  className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-medium shadow-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-8">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewSemesterName("");
                  setNewStartDate("");
                  setNewEndDate("");
                }}
                className="px-5 py-2.5 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all font-semibold shadow-sm hover:shadow"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSemester}
                className="px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all font-semibold shadow-md hover:shadow-lg"
              >
                Create Semester
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

