import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  toDateInputValue,
  todayInputValue,
} from '../utils/taskHelpers';

function buildInitialForm(task) {
  if (!task) {
    return {
      title: '',
      description: '',
      status: 'pending',
      priority: 'medium',
      dueDate: todayInputValue(),
      assigneeName: '',
      assigneeEmail: '',
      tagsInput: '',
    };
  }

  return {
    title: task.title || '',
    description: task.description || '',
    status: task.status || 'pending',
    priority: task.priority || 'medium',
    dueDate: toDateInputValue(task.dueDate),
    assigneeName: task.assignee?.name || '',
    assigneeEmail: task.assignee?.email || '',
    tagsInput: Array.isArray(task.tags) ? task.tags.join(', ') : '',
  };
}

function parseTags(raw) {
  const cleaned = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(cleaned)];
}

export default function TaskModal({ open, task, onClose, onSave }) {
  const isEditing = Boolean(task);
  const [form, setForm] = useState(() => buildInitialForm(task));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(task));
      setErrors({});
      setSubmitError('');
      setSubmitting(false);
    }
  }, [open, task]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const previewTags = parseTags(form.tagsInput);

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Title must be at least 3 characters.';
    if (form.title.trim().length > 120) next.title = 'Title cannot exceed 120 characters.';
    if (form.description.trim().length > 1000) next.description = 'Description max length is 1000.';
    if (!form.dueDate) {
      next.dueDate = 'Due date is required.';
    } else if (!isEditing && form.dueDate < todayInputValue()) {
      next.dueDate = 'Due date cannot be in the past.';
    }
    if (form.assigneeName.trim().length < 2) {
      next['assignee.name'] = 'Assignee name must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.assigneeEmail.trim())) {
      next['assignee.email'] = 'Enter a valid email address.';
    }
    if (previewTags.length > 5) {
      next.tags = 'Maximum 5 tags allowed.';
    } else if (previewTags.some((t) => t.length > 24)) {
      next.tags = 'Each tag must be 24 characters or fewer.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate,
      assignee: {
        name: form.assigneeName.trim(),
        email: form.assigneeEmail.trim().toLowerCase(),
      },
      tags: previewTags,
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      if (Array.isArray(err.fieldErrors) && err.fieldErrors.length > 0) {
        const mapped = {};
        for (const issue of err.fieldErrors) {
          const field = issue.field?.startsWith('tags.') ? 'tags' : issue.field;
          if (field) mapped[field] = issue.message;
        }
        setErrors(mapped);
      }
      setSubmitError(err.message || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm text-neutral-950 outline-none transition placeholder:text-neutral-400 ${
      errors[field]
        ? 'border-orange-500 bg-orange-50/40 focus:border-orange-600'
        : 'border-neutral-200 bg-neutral-50/60 focus:border-neutral-950 focus:bg-white'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2 id="task-modal-title" className="text-lg font-bold text-neutral-950">
              {isEditing ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-xs text-neutral-500">
              {isEditing
                ? 'Update details and save directly to MongoDB.'
                : 'All fields are validated on client and server.'}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-4 overflow-y-auto px-6 py-5">
          {submitError && (
            <div className="rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2.5 text-xs font-medium text-orange-800">
              {submitError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Title *
            </label>
            <input
              type="text"
              autoFocus
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="e.g., Implement API rate limiting"
              className={inputClass('title')}
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-orange-600">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              placeholder="Add acceptance criteria or implementation notes..."
              className={inputClass('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-orange-600">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setField('status', e.target.value)}
                className={inputClass('status')}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setField('priority', e.target.value)}
                className={inputClass('priority')}
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Due Date *
              </label>
              <input
                type="date"
                value={form.dueDate}
                min={isEditing ? undefined : todayInputValue()}
                onChange={(e) => setField('dueDate', e.target.value)}
                className={inputClass('dueDate')}
              />
              {errors.dueDate && (
                <p className="mt-1 text-xs font-medium text-orange-600">{errors.dueDate}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Assignee Name *
              </label>
              <input
                type="text"
                value={form.assigneeName}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, assigneeName: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next['assignee.name'];
                    return next;
                  });
                }}
                placeholder="e.g., Vrinda Khare"
                className={inputClass('assignee.name')}
              />
              {errors['assignee.name'] && (
                <p className="mt-1 text-xs font-medium text-orange-600">{errors['assignee.name']}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Assignee Email *
              </label>
              <input
                type="email"
                value={form.assigneeEmail}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, assigneeEmail: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next['assignee.email'];
                    return next;
                  });
                }}
                placeholder="vrinda@team.dev"
                className={inputClass('assignee.email')}
              />
              {errors['assignee.email'] && (
                <p className="mt-1 text-xs font-medium text-orange-600">{errors['assignee.email']}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Tags (comma separated, max 5)
            </label>
            <input
              type="text"
              value={form.tagsInput}
              onChange={(e) => setField('tagsInput', e.target.value)}
              placeholder="frontend, api, sprint-1"
              className={inputClass('tags')}
            />
            {errors.tags && (
              <p className="mt-1 text-xs font-medium text-orange-600">{errors.tags}</p>
            )}
            {previewTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {previewTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-neutral-950 px-2 py-0.5 text-[11px] font-medium text-white"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
