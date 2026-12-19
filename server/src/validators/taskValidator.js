import { z } from 'zod';

const statusEnum = z.enum(['pending', 'ongoing', 'completed']);
const priorityEnum = z.enum(['low', 'medium', 'high', 'critical']);

const assigneeSchema = z.object({
  name: z.string().trim().min(2, 'Assignee name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid assignee email'),
});

const tagsSchema = z
  .array(z.string().trim().min(1, 'Tag cannot be empty').max(24, 'Tag max length is 24'))
  .max(5, 'Maximum 5 tags allowed')
  .transform((arr) => [...new Set(arr.map((tag) => tag.toLowerCase()))]);

const startOfTodayUtc = () => {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  return now;
};

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  status: statusEnum.optional().default('pending'),
  priority: priorityEnum.optional().default('medium'),
  dueDate: z.coerce
    .date({ errorMap: () => ({ message: 'Enter a valid due date' }) })
    .refine((date) => date >= startOfTodayUtc(), {
      message: 'Due date cannot be in the past',
    }),
  assignee: assigneeSchema,
  tags: tagsSchema.optional().default([]),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    status: statusEnum.optional(),
    priority: priorityEnum.optional(),
    dueDate: z.coerce
      .date({ errorMap: () => ({ message: 'Enter a valid due date' }) })
      .optional(),
    assignee: assigneeSchema.partial().optional(),
    tags: tagsSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listTasksQuerySchema = z.object({
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  assignee: z.string().trim().max(100).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['dueDate', 'createdAt', 'updatedAt', 'title']).optional().default('dueDate'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
