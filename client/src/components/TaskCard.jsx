import React from 'react';
import { Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import {
  PRIORITY_STYLES,
  STATUS_OPTIONS,
  formatShortDate,
  getDueMeta,
  getInitials,
} from '../utils/taskHelpers';

export default function TaskCard({
  task,
  busy,
  onToggleComplete,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const isCompleted = task.status === 'completed';
  const dueMeta = getDueMeta(task.dueDate, task.status);
  const isOverdue = Boolean(
    task.isOverdue || (dueMeta.urgent && dueMeta.text.toLowerCase().includes('overdue'))
  );

  return (
    <div
      className={`group rounded-2xl border bg-white p-4 transition sm:p-5 ${
        isOverdue
          ? 'border-orange-300 hover:border-orange-500'
          : 'border-neutral-200 hover:border-neutral-400'
      } ${busy ? 'opacity-65' : ''}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleComplete(task)}
            title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
              isCompleted
                ? 'border-orange-500 bg-orange-500 text-white'
                : 'border-neutral-300 bg-white text-transparent hover:border-neutral-950'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4
                className={`text-sm font-semibold sm:text-[15px] ${
                  isCompleted ? 'text-neutral-400 line-through' : 'text-neutral-950'
                }`}
              >
                {task.title}
              </h4>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
                }`}
              >
                {task.priority}
              </span>
              {isOverdue && (
                <span className="inline-flex items-center rounded-md bg-orange-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {dueMeta.text}
                </span>
              )}
            </div>

            {task.description && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500 sm:text-sm">
                {task.description}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-medium ${
                  isOverdue
                    ? 'border-orange-200 bg-orange-50 text-orange-700'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-600'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {formatShortDate(task.dueDate)}
                {!isOverdue && !isCompleted && (
                  <span className="text-neutral-400">· {dueMeta.text}</span>
                )}
              </span>

              {Array.isArray(task.tags) &&
                task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-600"
                  >
                    #{tag}
                  </span>
                ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
          <div className="flex items-center gap-2 pr-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-950 text-[11px] font-bold text-white">
              {getInitials(task.assignee?.name)}
            </div>
            <div className="text-xs leading-tight">
              <p className="font-medium text-neutral-900">{task.assignee?.name}</p>
              <p className="max-w-[140px] truncate text-neutral-400">{task.assignee?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label={`Change status for ${task.title}`}
              disabled={busy}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value)}
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-900 outline-none transition focus:border-neutral-950"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(task)}
              title="Edit task"
              className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-600 transition hover:border-neutral-950 hover:text-neutral-950"
            >
              <Pencil className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(task)}
              title="Delete task"
              className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-600 transition hover:border-orange-500 hover:bg-orange-50 hover:text-orange-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
