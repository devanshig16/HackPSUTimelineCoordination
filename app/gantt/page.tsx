"use client";

import { useState, useEffect } from "react";
import { Task } from "@/types/task";
import { TEAM_LIST } from "@/data/teams";
import GanttTimeline from "@/components/GanttTimeline";
import TaskModal from "@/components/TaskModal";
import { loadTasks, saveTasks } from "@/utils/storage";

export default function GanttPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Load tasks from localStorage on mount
  useEffect(() => {
    const loadedTasks = loadTasks();
    setTasks(loadedTasks);
  }, []);

  // Save tasks to localStorage whenever they change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const handleTaskCreate = (taskData: Omit<Task, "id">): Task => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    setTasks((prev) => [...prev, newTask]);
    return newTask;
  };

  const handleTaskUpdate = (taskId: string, updates: Partial<Task>) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, ...updates } : task))
    );
  };

  const handleTaskDelete = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleModalSave = (taskData: Omit<Task, "id">) => {
    if (selectedTask) {
      handleTaskUpdate(selectedTask.id, taskData);
    } else {
      handleTaskCreate(taskData);
    }
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  return (
    <div className="w-full h-screen">
      <GanttTimeline
        tasks={tasks}
        teams={TEAM_LIST}
        onTaskCreate={handleTaskCreate}
        onTaskUpdate={handleTaskUpdate}
        onTaskDelete={handleTaskDelete}
        onTaskClick={handleTaskClick}
      />
      <TaskModal
        isOpen={isModalOpen}
        task={selectedTask}
        onClose={handleModalClose}
        onSave={handleModalSave}
        onDelete={handleTaskDelete}
        teams={TEAM_LIST}
        allTasks={tasks}
        currentUserTeam="co-executive" // TODO: Get from auth when implemented
      />
    </div>
  );
}

