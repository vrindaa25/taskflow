import mongoose from 'mongoose';
import Task from '../models/Task.js';
import {
  createTaskSchema,
  updateTaskSchema,
  listTasksQuerySchema,
} from '../validators/taskValidator.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function assertValidObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error('Invalid task ID format');
    err.statusCode = 400;
    throw err;
  }
}

export async function createTask(req, res, next) {
  try {
    const parsed = createTaskSchema.parse(req.body);
    const task = await Task.create({
      ...parsed,
      completedAt: parsed.status === 'completed' ? new Date() : null,
    });
    res.status(201).json({ data: task });
  } catch (err) {
    next(err);
  }
}

export async function getTasks(req, res, next) {
  try {
    const q = listTasksQuerySchema.parse(req.query);

    if (q.status === 'completed' && q.overdue === 'true') {
      return res.json({
        data: [],
        pagination: { total: 0, page: q.page, limit: q.limit, totalPages: 0 },
      });
    }

    const filter = {};
    const andClauses = [];

    if (q.status) filter.status = q.status;
    if (q.priority) filter.priority = q.priority;

    if (q.overdue === 'true') {
      if (!filter.status) filter.status = { $ne: 'completed' };
      filter.dueDate = { $lt: new Date() };
    } else if (q.overdue === 'false') {
      andClauses.push({
        $or: [{ status: 'completed' }, { dueDate: { $gte: new Date() } }],
      });
    }

    if (q.assignee) {
      const rx = new RegExp(escapeRegex(q.assignee), 'i');
      andClauses.push({
        $or: [{ 'assignee.email': rx }, { 'assignee.name': rx }],
      });
    }

    if (q.search) {
      const rx = new RegExp(escapeRegex(q.search), 'i');
      andClauses.push({
        $or: [{ title: rx }, { description: rx }, { tags: rx }],
      });
    }

    if (andClauses.length > 0) filter.$and = andClauses;

    const sortDir = q.order === 'desc' ? -1 : 1;
    const skip = (q.page - 1) * q.limit;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .sort({ [q.sort]: sortDir, _id: -1 })
        .skip(skip)
        .limit(q.limit),
      Task.countDocuments(filter),
    ]);

    return res.json({
      data: tasks,
      pagination: {
        total,
        page: q.page,
        limit: q.limit,
        totalPages: Math.ceil(total / q.limit),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getTaskById(req, res, next) {
  try {
    assertValidObjectId(req.params.id);
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json({ data: task });
  } catch (err) {
    return next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    assertValidObjectId(req.params.id);
    const parsed = updateTaskSchema.parse(req.body);

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const previousStatus = task.status;

    if (parsed.title !== undefined) task.title = parsed.title;
    if (parsed.description !== undefined) task.description = parsed.description;
    if (parsed.status !== undefined) task.status = parsed.status;
    if (parsed.priority !== undefined) task.priority = parsed.priority;
    if (parsed.dueDate !== undefined) task.dueDate = parsed.dueDate;
    if (parsed.tags !== undefined) task.tags = parsed.tags;

    if (parsed.assignee) {
      if (parsed.assignee.name !== undefined) task.assignee.name = parsed.assignee.name;
      if (parsed.assignee.email !== undefined) task.assignee.email = parsed.assignee.email;
    }

    if (previousStatus !== 'completed' && task.status === 'completed') {
      task.completedAt = new Date();
    } else if (previousStatus === 'completed' && task.status !== 'completed') {
      task.completedAt = null;
    }

    await task.save();
    return res.json({ data: task });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTask(req, res, next) {
  try {
    assertValidObjectId(req.params.id);
    const deleted = await Task.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json({ message: 'Task deleted', id: deleted._id });
  } catch (err) {
    return next(err);
  }
}

export async function getTaskStats(req, res, next) {
  try {
    const now = new Date();
    const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const rawEmail = typeof req.query.assigneeEmail === 'string' ? req.query.assigneeEmail : '';
    const matchStage = rawEmail.trim()
      ? { 'assignee.email': rawEmail.trim().toLowerCase() }
      : {};

    const [result] = await Task.aggregate([
      { $match: matchStage },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                completed: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
                },
                overdue: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$status', 'completed'] },
                          { $lt: ['$dueDate', now] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                dueSoon: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$status', 'completed'] },
                          { $gte: ['$dueDate', now] },
                          { $lte: ['$dueDate', in48Hours] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          workload: [
            {
              $group: {
                _id: '$assignee.email',
                name: { $first: '$assignee.name' },
                total: { $sum: 1 },
                open: {
                  $sum: { $cond: [{ $ne: ['$status', 'completed'] }, 1, 0] },
                },
                completed: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
                },
              },
            },
            { $sort: { open: -1, total: -1 } },
          ],
        },
      },
    ]);

    const summary = result?.totals?.[0] ?? {
      total: 0,
      completed: 0,
      overdue: 0,
      dueSoon: 0,
    };

    const byStatus = { pending: 0, ongoing: 0, completed: 0 };
    for (const row of result?.byStatus ?? []) {
      if (row._id in byStatus) byStatus[row._id] = row.count;
    }

    const byPriority = { low: 0, medium: 0, high: 0, critical: 0 };
    for (const row of result?.byPriority ?? []) {
      if (row._id in byPriority) byPriority[row._id] = row.count;
    }

    return res.json({
      data: {
        total: summary.total,
        overdue: summary.overdue,
        dueSoon: summary.dueSoon,
        completionRate:
          summary.total === 0 ? 0 : Math.round((summary.completed / summary.total) * 100),
        byStatus,
        byPriority,
        assigneeWorkload: (result?.workload ?? []).map((row) => ({
          email: row._id,
          name: row.name,
          total: row.total,
          open: row.open,
          completed: row.completed,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}
