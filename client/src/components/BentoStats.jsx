import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Layers, Users } from 'lucide-react';
import { getInitials } from '../utils/taskHelpers';

function SkeletonCard({ className = '' }) {
  return (
    <div className={`animate-pulse rounded-2xl border border-neutral-200 bg-white p-5 ${className}`}>
      <div className="h-3 w-24 rounded bg-neutral-200" />
      <div className="mt-4 h-8 w-16 rounded bg-neutral-200" />
      <div className="mt-4 h-2 w-full rounded bg-neutral-100" />
    </div>
  );
}

export default function BentoStats({
  stats,
  loading,
  activeAssignee,
  onFilterAssignee,
  onQuickFilter,
}) {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <SkeletonCard className="md:col-span-5 h-44" />
        <SkeletonCard className="md:col-span-2 h-44" />
        <SkeletonCard className="md:col-span-2 h-44" />
        <SkeletonCard className="md:col-span-3 h-44" />
        <SkeletonCard className="md:col-span-6 h-40" />
        <SkeletonCard className="md:col-span-6 h-40" />
      </div>
    );
  }

  if (!stats) return null;

  const {
    total = 0,
    overdue = 0,
    dueSoon = 0,
    completionRate = 0,
    byStatus = { pending: 0, ongoing: 0, completed: 0 },
    byPriority = { low: 0, medium: 0, high: 0, critical: 0 },
    assigneeWorkload = [],
  } = stats;

  const pct = (value) => (total === 0 ? 0 : Math.round((value / total) * 100));

  const priorityRows = [
    { key: 'critical', label: 'Critical', bar: 'bg-neutral-950' },
    { key: 'high', label: 'High', bar: 'bg-orange-500' },
    { key: 'medium', label: 'Medium', bar: 'bg-neutral-500' },
    { key: 'low', label: 'Low', bar: 'bg-neutral-300' },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-neutral-900 bg-neutral-950 p-6 text-white md:col-span-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Completion Velocity
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-5xl font-bold tracking-tight">{completionRate}%</span>
              <span className="text-sm text-neutral-400">
                {byStatus.completed} of {total} done
              </span>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div
            className="h-full rounded-full bg-orange-500 transition-all duration-500"
            style={{ width: `${completionRate}%` }}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => onQuickFilter({ status: 'pending', overdue: '' })}
            className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-neutral-300 transition hover:border-neutral-600 hover:text-white"
          >
            Pending: <span className="font-semibold text-white">{byStatus.pending}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickFilter({ status: 'ongoing', overdue: '' })}
            className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-neutral-300 transition hover:border-neutral-600 hover:text-white"
          >
            Ongoing: <span className="font-semibold text-white">{byStatus.ongoing}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickFilter({ status: 'completed', overdue: '' })}
            className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-neutral-300 transition hover:border-orange-500/50 hover:text-orange-400"
          >
            Completed: <span className="font-semibold text-orange-400">{byStatus.completed}</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onQuickFilter({ overdue: 'true', status: '' })}
        className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition md:col-span-2 ${
          overdue > 0
            ? 'border-orange-300 bg-orange-50 hover:border-orange-500'
            : 'border-neutral-200 bg-white hover:border-neutral-400'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Overdue
          </span>
          <AlertTriangle
            className={`h-4 w-4 ${overdue > 0 ? 'text-orange-600' : 'text-neutral-400'}`}
          />
        </div>
        <div className="mt-4">
          <p className={`text-4xl font-bold ${overdue > 0 ? 'text-orange-600' : 'text-neutral-950'}`}>
            {overdue}
          </p>
          <p className="mt-1 text-xs text-neutral-500 group-hover:text-neutral-800">
            {overdue > 0 ? 'View overdue →' : 'All caught up'}
          </p>
        </div>
      </button>

      <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 md:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Due 48h
          </span>
          <Clock className="h-4 w-4 text-neutral-400" />
        </div>
        <div className="mt-4">
          <p className="text-4xl font-bold text-neutral-950">{dueSoon}</p>
          <p className="mt-1 text-xs text-neutral-500">Upcoming window</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onQuickFilter({ status: '', priority: '', overdue: '', assignee: '' })}
        className="group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 text-left transition hover:border-neutral-400 md:col-span-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Total Tasks
          </span>
          <Layers className="h-4 w-4 text-neutral-400" />
        </div>
        <div className="mt-4">
          <p className="text-4xl font-bold text-neutral-950">{total}</p>
          <p className="mt-1 text-xs text-neutral-500 group-hover:text-neutral-800">
            {byStatus.pending + byStatus.ongoing} active in queue →
          </p>
        </div>
      </button>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 md:col-span-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-950">Status Distribution</h3>
          <span className="text-xs text-neutral-500">Live from MongoDB</span>
        </div>
        <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className="bg-neutral-300 transition-all duration-500"
            style={{ width: `${pct(byStatus.pending)}%` }}
            title={`Pending: ${byStatus.pending}`}
          />
          <div
            className="bg-neutral-950 transition-all duration-500"
            style={{ width: `${pct(byStatus.ongoing)}%` }}
            title={`Ongoing: ${byStatus.ongoing}`}
          />
          <div
            className="bg-orange-500 transition-all duration-500"
            style={{ width: `${pct(byStatus.completed)}%` }}
            title={`Completed: ${byStatus.completed}`}
          />
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            { key: 'pending', label: 'Pending', count: byStatus.pending, dot: 'bg-neutral-300' },
            { key: 'ongoing', label: 'Ongoing', count: byStatus.ongoing, dot: 'bg-neutral-950' },
            { key: 'completed', label: 'Completed', count: byStatus.completed, dot: 'bg-orange-500' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onQuickFilter({ status: item.key, overdue: '' })}
              className="rounded-xl border border-neutral-100 bg-neutral-50 px-3 py-2.5 text-left transition hover:border-neutral-300"
            >
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                {item.label}
              </div>
              <p className="mt-1 text-xl font-bold text-neutral-950">
                {item.count}
                <span className="ml-1.5 text-xs font-normal text-neutral-400">
                  {pct(item.count)}%
                </span>
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 md:col-span-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-950">Priority Breakdown</h3>
          <span className="text-xs text-neutral-500">Click bar to filter</span>
        </div>
        <div className="mt-4 space-y-3">
          {priorityRows.map((row) => {
            const count = byPriority[row.key] || 0;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() => onQuickFilter({ priority: row.key, overdue: '' })}
                className="group grid w-full grid-cols-12 items-center gap-3 text-left"
              >
                <span className="col-span-3 text-xs font-medium text-neutral-600 group-hover:text-neutral-950">
                  {row.label}
                </span>
                <div className="col-span-7 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.bar}`}
                    style={{ width: `${pct(count)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right text-xs font-semibold text-neutral-950">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 md:col-span-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-neutral-500" />
            <h3 className="text-sm font-semibold text-neutral-950">Team Workload</h3>
          </div>
          {activeAssignee ? (
            <button
              type="button"
              onClick={() => onFilterAssignee('')}
              className="text-xs font-medium text-orange-600 hover:underline"
            >
              Clear assignee filter
            </button>
          ) : (
            <span className="text-xs text-neutral-500">Click a teammate to filter tasks</span>
          )}
        </div>
        {assigneeWorkload.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No assignee data yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {assigneeWorkload.map((member) => {
              const isActive = activeAssignee.toLowerCase() === member.email.toLowerCase();
              const memberPct =
                member.total === 0 ? 0 : Math.round((member.completed / member.total) * 100);
              return (
                <button
                  key={member.email}
                  type="button"
                  onClick={() => onFilterAssignee(isActive ? '' : member.email)}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    isActive
                      ? 'border-orange-500 bg-orange-50/70'
                      : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-400 hover:bg-white'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                      isActive ? 'bg-orange-500 text-white' : 'bg-neutral-950 text-white'
                    }`}
                  >
                    {getInitials(member.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-neutral-950">
                        {member.name}
                      </p>
                      <span className="shrink-0 text-xs font-semibold text-neutral-600">
                        {member.open} open
                      </span>
                    </div>
                    <p className="truncate text-xs text-neutral-500">{member.email}</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div
                        className="h-full rounded-full bg-orange-500 transition-all"
                        style={{ width: `${memberPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
