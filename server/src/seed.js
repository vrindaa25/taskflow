import 'dotenv/config';
import mongoose from 'mongoose';
import Task from './models/Task.js';
import { connectDB } from './config/db.js';

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const seedTasks = [
  {
    title: 'Configure CI pipeline for staging deploys',
    description: 'Add lint, build, and automated smoke tests before container push.',
    status: 'ongoing',
    priority: 'critical',
    dueDate: daysFromNow(-2),
    assignee: { name: 'Aarav Mehta', email: 'aarav@team.dev' },
    tags: ['devops', 'ci'],
  },
  {
    title: 'Audit API rate-limiting headers',
    description: 'Verify X-RateLimit-Remaining behavior behind reverse proxy.',
    status: 'pending',
    priority: 'high',
    dueDate: daysFromNow(1),
    assignee: { name: 'Riya Nair', email: 'riya@team.dev' },
    tags: ['security', 'api'],
  },
  {
    title: 'Draft onboarding checklist for interns',
    description: 'Document local env setup, branch naming, and PR template.',
    status: 'completed',
    priority: 'low',
    dueDate: daysFromNow(-4),
    completedAt: daysFromNow(-5),
    assignee: { name: 'Vrinda Khare', email: 'vrinda@team.dev' },
    tags: ['docs'],
  },
  {
    title: 'Fix mobile drawer focus trap',
    description: 'Trap keyboard tab navigation inside the edit task modal.',
    status: 'ongoing',
    priority: 'medium',
    dueDate: daysFromNow(1.5),
    assignee: { name: 'Vrinda Khare', email: 'vrinda@team.dev' },
    tags: ['frontend', 'a11y'],
  },
  {
    title: 'Add MongoDB compound index benchmarks',
    description: 'Compare COLLSCAN vs IXSCAN on filtered /tasks queries.',
    status: 'pending',
    priority: 'high',
    dueDate: daysFromNow(5),
    assignee: { name: 'Aarav Mehta', email: 'aarav@team.dev' },
    tags: ['mongodb', 'perf'],
  },
  {
    title: 'Archive deprecated webhook secret keys',
    description: 'Rotate legacy keys and remove stale staging references.',
    status: 'completed',
    priority: 'critical',
    dueDate: daysFromNow(-1),
    completedAt: daysFromNow(-2),
    assignee: { name: 'Riya Nair', email: 'riya@team.dev' },
    tags: ['security'],
  },
  {
    title: 'Standardize error toast messages',
    description: 'Map backend Zod field errors directly under form inputs.',
    status: 'pending',
    priority: 'medium',
    dueDate: daysFromNow(-1),
    assignee: { name: 'Vrinda Khare', email: 'vrinda@team.dev' },
    tags: ['ux', 'frontend'],
  },
  {
    title: 'Review quarterly cloud cost alerts',
    description: 'Tune threshold alerts for idle staging clusters.',
    status: 'completed',
    priority: 'low',
    dueDate: daysFromNow(3),
    completedAt: daysFromNow(-1),
    assignee: { name: 'Aarav Mehta', email: 'aarav@team.dev' },
    tags: ['cloud'],
  },
];

async function run() {
  try {
    await connectDB();
    await Task.deleteMany({});
    const inserted = await Task.insertMany(seedTasks);
    console.log(`Seeded ${inserted.length} tasks.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
