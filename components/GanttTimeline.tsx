"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Task, TaskStatus } from "@/types/task";
import { Team, TeamId } from "@/types";
import {
  getDaysBetween,
  addDays,
  getStartOfDay,
  isToday,
  isOverdue,
  formatDate,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  getFirstDayOfWeek,
  getLastDayOfWeek,
  getDaysInMonth,
} from "@/utils/dateUtils";
import {
  areDependenciesComplete,
  getIncompleteDependencies,
  hasDependencyConflict,
} from "@/utils/dependencies";

interface GanttTimelineProps {
  tasks: Task[];
  teams: Team[];
  onTaskCreate: (task: Omit<Task, "id">) => Task;
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskClick: (task: Task) => void;
}


interface DragState {
  type: "create" | "move" | "resize-left" | "resize-right" | null;
  taskId: string | null;
  startTeamId: TeamId | null;
  startDate: Date | null;
  startX: number;
  currentX: number;
  currentY: number;
}

const PIXELS_PER_DAY_FIXED = 40; // Fixed readable size - much more spacious
const ROW_HEIGHT = 70; // Slightly reduced for better team density
const TEAM_COLUMN_WIDTH = 200; // Wider team column

export default function GanttTimeline({
  tasks,
  teams,
  onTaskCreate,
  onTaskUpdate,
  onTaskDelete,
  onTaskClick,
}: GanttTimelineProps) {
  const [visibleStartDate, setVisibleStartDate] = useState(() => {
    const today = new Date();
    return getFirstDayOfMonth(today);
  });
  const [dragState, setDragState] = useState<DragState>({
    type: null,
    taskId: null,
    startTeamId: null,
    startDate: null,
    startX: 0,
    currentX: 0,
    currentY: 0,
  });

  const timelineRef = useRef<HTMLDivElement>(null);
  const creatingTaskRef = useRef<Omit<Task, "id"> | null>(null);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  // Calculate visible date range (always month view)
  const visibleDateRange = useMemo(() => {
    const start = getFirstDayOfMonth(visibleStartDate);
    const end = getLastDayOfMonth(visibleStartDate);
    return { start, end };
  }, [visibleStartDate]);

  // Calculate timeline metrics - fixed pixel per day for readability
  const timelineMetrics = useMemo(() => {
    const { start, end } = visibleDateRange;
    const totalDays = getDaysBetween(start, end) + 1;
    
    // Use fixed pixel per day for consistent, readable sizing
    const width = totalDays * PIXELS_PER_DAY_FIXED;
    
    return { start, end, totalDays, width, pixelsPerDay: PIXELS_PER_DAY_FIXED };
  }, [visibleDateRange]);

  // Get current date position
  const currentDatePosition = useMemo(() => {
    const today = new Date();
    if (today < timelineMetrics.start || today > timelineMetrics.end) {
      return null;
    }
    const daysFromStart = getDaysBetween(timelineMetrics.start, today);
    return daysFromStart * timelineMetrics.pixelsPerDay;
  }, [timelineMetrics]);

  // Navigation handlers
  const handlePrevious = () => {
    const newDate = new Date(visibleStartDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setVisibleStartDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(visibleStartDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setVisibleStartDate(newDate);
  };

  const handleToday = () => {
    const today = new Date();
    setVisibleStartDate(getFirstDayOfMonth(today));
  };

  // Convert X coordinate to date
  const xToDate = useCallback(
    (x: number): Date => {
      const days = Math.floor(x / timelineMetrics.pixelsPerDay);
      return addDays(timelineMetrics.start, days);
    },
    [timelineMetrics.start, timelineMetrics.pixelsPerDay]
  );

  // Get team index from Y coordinate (accounting for sticky header)
  const getTeamFromY = useCallback(
    (y: number): TeamId | null => {
      // Header height: Month header (56px) + Day header (96px) = 152px
      const headerHeight = 152;
      const adjustedY = y - headerHeight;
      if (adjustedY < 0) return null;
      const rowIndex = Math.floor(adjustedY / ROW_HEIGHT);
      if (rowIndex >= 0 && rowIndex < teams.length) {
        return teams[rowIndex].id;
      }
      return null;
    },
    [teams]
  );

  // Mouse handlers for drag operations
  const handleMouseDown = (e: React.MouseEvent, task: Task | null, type: DragState["type"]) => {
    if (e.button !== 0) return; // Only left mouse button

    // Prevent drag/resize for locked tasks
    if (task?.isLocked) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const rect = timelineRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Account for scroll position when calculating X
    const scrollLeft = timelineRef.current?.scrollLeft || 0;
    const x = e.clientX - rect.left + scrollLeft - TEAM_COLUMN_WIDTH;
    const y = e.clientY - rect.top;

    if (task) {
      // Editing existing task
      const taskStartDate = new Date(task.startDate);
      const taskEndDate = new Date(task.endDate);
      const taskStartX = getDaysBetween(timelineMetrics.start, taskStartDate) * timelineMetrics.pixelsPerDay;
      const taskEndX = getDaysBetween(timelineMetrics.start, taskEndDate) * timelineMetrics.pixelsPerDay;

      // Determine if resizing or moving
      const resizeThreshold = 10;
      if (x < taskStartX + resizeThreshold) {
      setDragState({
        type: "resize-left",
        taskId: task.id,
        startTeamId: task.teamId,
        startDate: taskStartDate,
        startX: x,
        currentX: x,
        currentY: y,
      });
      } else if (x > taskEndX - resizeThreshold) {
      setDragState({
        type: "resize-right",
        taskId: task.id,
        startTeamId: task.teamId,
        startDate: taskEndDate,
        startX: x,
        currentX: x,
        currentY: y,
      });
      } else {
      setDragState({
        type: "move",
        taskId: task.id,
        startTeamId: task.teamId,
        startDate: taskStartDate,
        startX: x,
        currentX: x,
        currentY: y,
      });
      }
    } else {
      // Creating new task
      const teamId = getTeamFromY(y);
      if (!teamId) return;

      const startDate = xToDate(x);
      setDragState({
        type: "create",
        taskId: null,
        startTeamId: teamId,
        startDate: getStartOfDay(startDate),
        startX: x,
        currentX: x,
        currentY: y,
      });
    }

    e.preventDefault();
    e.stopPropagation();
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState.type || !timelineRef.current) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const scrollLeft = timelineRef.current.scrollLeft || 0;
      const x = e.clientX - rect.left + scrollLeft - TEAM_COLUMN_WIDTH;
      const y = e.clientY - rect.top;

      setDragState((prev) => ({ ...prev, currentX: x, currentY: y }));

      if (dragState.type === "create") {
        const endDate = xToDate(Math.max(x, dragState.startX));
        const startDate = xToDate(Math.min(x, dragState.startX));
        const teamId = getTeamFromY(y) || dragState.startTeamId!;

        creatingTaskRef.current = {
          teamId,
          title: "New Task",
          startDate: getStartOfDay(startDate).toISOString(),
          endDate: getStartOfDay(endDate).toISOString(),
          status: "planned",
        };
      }
    },
    [dragState, xToDate, getTeamFromY]
  );

  const handleMouseUp = useCallback(() => {
    if (!dragState.type) return;

    if (dragState.type === "create" && creatingTaskRef.current) {
      const task = creatingTaskRef.current;
      // Only create if duration is at least 1 day
      const start = new Date(task.startDate);
      const end = new Date(task.endDate);
      if (getDaysBetween(start, end) >= 0) {
        const createdTask = onTaskCreate(task);
        // Open modal to edit the newly created task
        onTaskClick(createdTask);
      }
      creatingTaskRef.current = null;
    } else if (dragState.type === "move" && dragState.taskId) {
      const task = tasks.find((t) => t.id === dragState.taskId);
      if (!task) return;

      const deltaDays = Math.round((dragState.currentX - dragState.startX) / timelineMetrics.pixelsPerDay);
      const newStartDate = addDays(dragState.startDate!, deltaDays);
      const duration = getDaysBetween(new Date(task.startDate), new Date(task.endDate));
      const newEndDate = addDays(newStartDate, duration);

      const teamId = getTeamFromY(dragState.currentY);

      onTaskUpdate(dragState.taskId, {
        startDate: getStartOfDay(newStartDate).toISOString(),
        endDate: getStartOfDay(newEndDate).toISOString(),
        ...(teamId && teamId !== task.teamId ? { teamId } : {}),
      });
    } else if (dragState.type === "resize-left" && dragState.taskId) {
      const task = tasks.find((t) => t.id === dragState.taskId);
      if (!task) return;

      const deltaDays = Math.round((dragState.currentX - dragState.startX) / timelineMetrics.pixelsPerDay);
      const newStartDate = addDays(dragState.startDate!, deltaDays);
      const endDate = new Date(task.endDate);

      if (newStartDate < endDate) {
        onTaskUpdate(dragState.taskId, {
          startDate: getStartOfDay(newStartDate).toISOString(),
        });
      }
    } else if (dragState.type === "resize-right" && dragState.taskId) {
      const task = tasks.find((t) => t.id === dragState.taskId);
      if (!task) return;

      const deltaDays = Math.round((dragState.currentX - dragState.startX) / timelineMetrics.pixelsPerDay);
      const newEndDate = addDays(dragState.startDate!, deltaDays);
      const startDate = new Date(task.startDate);

      if (newEndDate > startDate) {
        onTaskUpdate(dragState.taskId, {
          endDate: getStartOfDay(newEndDate).toISOString(),
        });
      }
    }

    setDragState({
      type: null,
      taskId: null,
      startTeamId: null,
      startDate: null,
      startX: 0,
      currentX: 0,
      currentY: 0,
    });
  }, [dragState, tasks, onTaskCreate, onTaskUpdate, getTeamFromY]);

  useEffect(() => {
    if (dragState.type) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [dragState.type, handleMouseMove, handleMouseUp]);

  // Generate day headers
  const dayHeaders = useMemo(() => {
    const days: Date[] = [];
    let current = new Date(timelineMetrics.start);
    while (current <= timelineMetrics.end) {
      days.push(new Date(current));
      current = addDays(current, 1);
    }
    return days;
  }, [timelineMetrics]);

  // Generate month headers
  const monthHeaders = useMemo(() => {
    const months: { month: string; year: number; startDate: Date; position: number }[] = [];
    let current = new Date(timelineMetrics.start);
    current.setDate(1);

    while (current <= timelineMetrics.end) {
      const monthName = current.toLocaleDateString("en-US", { month: "short" });
      const year = current.getFullYear();
      const daysFromStart = getDaysBetween(timelineMetrics.start, current);
      months.push({
        month: monthName,
        year,
        startDate: new Date(current),
        position: daysFromStart * timelineMetrics.pixelsPerDay,
      });
      current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    }
    return months;
  }, [timelineMetrics]);

  // Get task position
  const getTaskPosition = (task: Task) => {
    const startDate = new Date(task.startDate);
    const endDate = new Date(task.endDate);

    if (endDate < timelineMetrics.start || startDate > timelineMetrics.end) {
      return null; // Task is outside visible range
    }

    const visibleStart = startDate < timelineMetrics.start ? timelineMetrics.start : startDate;
    const visibleEnd = endDate > timelineMetrics.end ? timelineMetrics.end : endDate;

    const left = getDaysBetween(timelineMetrics.start, visibleStart) * timelineMetrics.pixelsPerDay;
    const width = (getDaysBetween(visibleStart, visibleEnd) + 1) * timelineMetrics.pixelsPerDay;

    return { left, width };
  };

  // Get task center position for dependency arrows
  const getTaskCenter = (task: Task, teamIndex: number) => {
    const position = getTaskPosition(task);
    if (!position) return null;

    const centerX = position.left + position.width / 2;
    const centerY = teamIndex * ROW_HEIGHT + ROW_HEIGHT / 2;

    return { x: centerX + TEAM_COLUMN_WIDTH, y: centerY };
  };

  // Get dependency arrows for a task
  const getDependencyArrows = (task: Task, teamIndex: number) => {
    if (!task.dependsOn || task.dependsOn.length === 0) return [];

    const taskCenter = getTaskCenter(task, teamIndex);
    if (!taskCenter) return [];

    return task.dependsOn
      .map((depId) => {
        const depTask = tasks.find((t) => t.id === depId);
        if (!depTask) return null;

        const depTeamIndex = teams.findIndex((t) => t.id === depTask.teamId);
        if (depTeamIndex === -1) return null;

        const depCenter = getTaskCenter(depTask, depTeamIndex);
        if (!depCenter) return null;

        return {
          from: depCenter,
          to: taskCenter,
          fromTask: depTask,
          toTask: task,
        };
      })
      .filter((arrow): arrow is NonNullable<typeof arrow> => arrow !== null);
  };

  // Get creating task preview
  const creatingTaskPreview = useMemo(() => {
    if (dragState.type !== "create" || !creatingTaskRef.current) return null;

    const startX = Math.min(dragState.startX, dragState.currentX);
    const endX = Math.max(dragState.startX, dragState.currentX);
    const width = endX - startX;

    return {
      left: startX,
      width: Math.max(width, timelineMetrics.pixelsPerDay),
      teamIndex: teams.findIndex((t) => t.id === dragState.startTeamId),
    };
  }, [dragState, teams]);

  return (
    <div className="w-full h-screen flex flex-col bg-white">
      {/* Header Controls */}
      <div className="flex items-center justify-between p-4 border-b bg-gray-50 sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevious}
            className="px-4 py-2 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-medium shadow-sm"
          >
            ← Previous Month
          </button>
          <button
            onClick={handleNext}
            className="px-4 py-2 bg-white border border-gray-300 rounded hover:bg-gray-50 text-sm font-medium shadow-sm"
          >
            Next Month →
          </button>
          <button
            onClick={handleToday}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium shadow-sm"
          >
            Today
          </button>
        </div>
        <div className="text-sm text-gray-600 font-medium">
          {visibleStartDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </div>
      </div>

      {/* Timeline Container - Scrollable */}
      <div className="flex-1 overflow-auto" ref={timelineRef}>
        {/* Sticky Header */}
        <div
          className="sticky top-0 z-10 bg-white border-b-2 border-gray-300"
          style={{ 
            marginLeft: `${TEAM_COLUMN_WIDTH}px`,
            width: `${timelineMetrics.width}px`
          }}
        >
          {/* Month Headers */}
          <div className="relative h-14 border-b-2 border-gray-300 bg-gray-50" style={{ width: `${timelineMetrics.width}px` }}>
              {monthHeaders.map((header, idx) => {
                // Calculate width based on days in month
                const daysInMonth = getDaysInMonth(header.startDate);
                const monthWidth = daysInMonth * timelineMetrics.pixelsPerDay;
                
                return (
                  <div
                    key={idx}
                    className="absolute top-0 h-full border-l-2 border-gray-300 flex items-center px-5 text-lg font-bold text-gray-800 bg-white"
                    style={{ left: `${header.position}px`, width: `${monthWidth}px` }}
                  >
                    {header.month} {header.year}
                  </div>
                );
              })}
            </div>

          {/* Day Headers */}
          <div className="relative h-24 border-b border-gray-200" style={{ width: `${timelineMetrics.width}px` }}>
            {dayHeaders.map((day, idx) => {
              const isCurrentDay = isToday(day);
              const left = idx * timelineMetrics.pixelsPerDay;
              const isFirstOfMonth = day.getDate() === 1;
              const isWeekend = day.getDay() === 0 || day.getDay() === 6;
              // Checkered pattern: alternate every day
              const isEven = idx % 2 === 0;
              const bgColor = isWeekend 
                ? (isEven ? "bg-gray-100" : "bg-gray-50")
                : (isEven ? "bg-white" : "bg-gray-50");
              
              return (
                <div
                  key={idx}
                  className={`absolute top-0 h-full border-l border-gray-200 flex flex-col items-center justify-center px-2 ${bgColor}`}
                  style={{ left: `${left}px`, width: `${timelineMetrics.pixelsPerDay}px`, minWidth: `${timelineMetrics.pixelsPerDay}px` }}
                >
                  <div className={`font-bold text-lg ${isCurrentDay ? "text-blue-600" : isFirstOfMonth ? "text-gray-800" : "text-gray-700"}`}>
                    {day.getDate()}
                  </div>
                  <div className={`text-xs font-semibold mt-1 ${isCurrentDay ? "text-blue-500" : "text-gray-500"}`}>
                    {day.toLocaleDateString("en-US", { weekday: "short" })}
                  </div>
                </div>
              );
            })}

            {/* Current Date Indicator */}
            {currentDatePosition !== null && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-blue-600 z-20"
                style={{ left: `${currentDatePosition}px` }}
              />
            )}
          </div>
        </div>

        {/* Timeline Grid */}
        <div className="relative" style={{ 
          minHeight: `${teams.length * ROW_HEIGHT}px`, 
          width: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px`,
          minWidth: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px`
        }}>
          {/* Dependency Arrows Layer (rendered once for all teams) */}
          {hoveredTaskId && (() => {
            const hoveredTask = tasks.find((t) => t.id === hoveredTaskId);
            if (!hoveredTask) return null;
            
            const hoveredTeamIndex = teams.findIndex((t) => t.id === hoveredTask.teamId);
            if (hoveredTeamIndex === -1) return null;
            
            const allArrows = getDependencyArrows(hoveredTask, hoveredTeamIndex);
            if (allArrows.length === 0) return null;

            return (
              <svg
                className="absolute top-0 left-0 pointer-events-none z-5"
                style={{
                  width: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px`,
                  height: `${teams.length * ROW_HEIGHT}px`,
                  marginLeft: `${TEAM_COLUMN_WIDTH}px`,
                }}
              >
                {allArrows.map((arrow, idx) => {
                  const isComplete = arrow.fromTask.status === "completed";
                  return (
                    <g key={idx}>
                      <line
                        x1={arrow.from.x - TEAM_COLUMN_WIDTH}
                        y1={arrow.from.y}
                        x2={arrow.to.x - TEAM_COLUMN_WIDTH}
                        y2={arrow.to.y}
                        stroke={isComplete ? "#10b981" : "#f59e0b"}
                        strokeWidth="2"
                        strokeDasharray={isComplete ? "none" : "4,4"}
                        markerEnd="url(#arrowhead-dependency)"
                        opacity="0.7"
                      />
                    </g>
                  );
                })}
                <defs>
                  <marker
                    id="arrowhead-dependency"
                    markerWidth="8"
                    markerHeight="8"
                    refX="7"
                    refY="4"
                    orient="auto"
                  >
                    <polygon points="0 0, 8 4, 0 8" fill="#6b7280" />
                  </marker>
                </defs>
              </svg>
            );
          })()}
          
          {/* Team Rows */}
          {teams.map((team, teamIndex) => {
            const teamTasks = tasks.filter((t) => t.teamId === team.id);
            const rowTop = teamIndex * ROW_HEIGHT;

            return (
              <div
                key={team.id}
                className="relative border-b-2 border-gray-300"
                style={{ 
                  height: `${ROW_HEIGHT}px`, 
                  width: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px`, 
                  minWidth: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px` 
                }}
              >
                {/* Team Label (Sticky) */}
                <div
                  className="sticky left-0 top-0 bottom-0 flex items-center px-4 bg-white border-r-2 border-gray-300 z-10"
                  style={{
                    width: `${TEAM_COLUMN_WIDTH}px`,
                    backgroundColor: `${team.color}15`,
                  }}
                >
                  <span className="font-bold text-base" style={{ color: team.color }}>
                    {team.name}
                  </span>
                </div>

                {/* Horizontal border line extending full width */}
                <div
                  className="absolute left-0 right-0 bottom-0 border-b-2 border-gray-300 z-0"
                  style={{ 
                    width: `${timelineMetrics.width + TEAM_COLUMN_WIDTH}px`,
                    left: 0
                  }}
                />
                
                {/* Timeline Area - Full width for dragging */}
                <div
                  className="absolute top-0 bottom-0 cursor-crosshair"
                  style={{ 
                    left: `${TEAM_COLUMN_WIDTH}px`,
                    width: `${timelineMetrics.width}px`
                  }}
                  onMouseDown={(e) => handleMouseDown(e, null, "create")}
                >
                  {/* Checkered Background */}
                  {dayHeaders.map((_, idx) => {
                    const isEven = idx % 2 === 0;
                    const bgColor = isEven ? "bg-white" : "bg-gray-50";
                    return (
                      <div
                        key={`bg-${idx}`}
                        className={`absolute top-0 bottom-0 ${bgColor}`}
                        style={{ 
                          left: `${idx * timelineMetrics.pixelsPerDay}px`,
                          width: `${timelineMetrics.pixelsPerDay}px`
                        }}
                      />
                    );
                  })}
                  
                  {/* Grid Lines */}
                  {dayHeaders.map((_, idx) => (
                    <div
                      key={idx}
                      className="absolute top-0 bottom-0 border-l border-gray-200"
                      style={{ left: `${idx * timelineMetrics.pixelsPerDay}px` }}
                    />
                  ))}


                  {/* Tasks */}
                  {teamTasks.map((task) => {
                    const position = getTaskPosition(task);
                    if (!position) return null;

                    const startDate = new Date(task.startDate);
                    const endDate = new Date(task.endDate);
                    const overdue = isOverdue(endDate);
                    const isCompleted = task.status === "completed";
                    const isLocked = task.isLocked || false;
                    const incompleteDeps = getIncompleteDependencies(task, tasks);
                    const hasDepsWarning = incompleteDeps.length > 0;
                    const hasConflict = hasDependencyConflict(task, tasks);

                    return (
                      <div
                        key={task.id}
                        className={`absolute top-3 bottom-3 rounded-lg px-3 py-2 flex items-center transition-shadow ${
                          isCompleted ? "opacity-60" : ""
                        } ${overdue ? "ring-2 ring-red-500" : ""} ${
                          isLocked ? "border-2 border-gray-800 cursor-not-allowed" : "cursor-move hover:shadow-lg"
                        } ${hasDepsWarning ? "ring-2 ring-amber-400" : ""}`}
                        style={{
                          left: `${position.left}px`,
                          width: `${Math.max(position.width, 80)}px`,
                          backgroundColor: isCompleted ? "#e5e7eb" : team.color,
                          color: isCompleted ? "#6b7280" : "white",
                        }}
                        onMouseDown={(e) => handleMouseDown(e, task, "move")}
                        onMouseEnter={() => setHoveredTaskId(task.id)}
                        onMouseLeave={() => setHoveredTaskId(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onTaskClick(task);
                        }}
                        title={`${task.title} (${formatDate(startDate)} - ${formatDate(endDate)})${isLocked ? " [LOCKED]" : ""}${hasDepsWarning ? ` [${incompleteDeps.length} incomplete dependency(s)]` : ""}`}
                      >
                        <div className="truncate text-sm font-semibold flex items-center gap-1.5">
                          {isLocked && <span className="text-base">🔒</span>}
                          {hasDepsWarning && <span className="text-base">⚠️</span>}
                          {isCompleted && <span>✓</span>}
                          {task.title}
                        </div>
                      </div>
                    );
                  })}

                  {/* Creating Task Preview */}
                  {creatingTaskPreview && creatingTaskPreview.teamIndex === teamIndex && (
                    <div
                      className="absolute top-3 bottom-3 rounded-lg px-3 py-2 flex items-center bg-gray-300 opacity-50 border-2 border-dashed border-gray-400"
                      style={{
                        left: `${creatingTaskPreview.left}px`,
                        width: `${creatingTaskPreview.width}px`,
                      }}
                    >
                      <div className="truncate text-sm font-semibold text-gray-700">New Task</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

