import { TASK_DEFINITIONS, type TaskDefinition } from './balance';

export interface Plan {
  scenario: number;
  title: string;
  step: string;
}

interface Scenario {
  name: string;
  description: string;
  tasks?: [string, string, number][];
}

export const scenarios: Scenario[] = [
  { name: 'Classic Day', description: 'Balance code, class and exercise before midnight.' },
  { name: 'Exam Eve', description: 'Check your weak spots before a noon practice test.', tasks: [
    ['Find weak spots', 'List three topics', 12],
    ['Take a mock test', 'Set a timer', 15],
    ['Write flashcards', 'Pick one formula', 18],
    ['Review mistakes', 'Open your notes', 21],
    ['Pack exam bag', 'Find your ID', 23],
  ] },
  { name: 'Internship Deadline', description: 'Ship a fix and prepare a demo before the team signs off.', tasks: [
    ['Trace the crash', 'Open the logs', 11],
    ['Ship a fix', 'Read the failing test', 14],
    ['Write release notes', 'List the changes', 16],
    ['Prepare demo', 'Open a blank deck', 18],
    ['Take a walk', 'Grab your shoes', 21],
  ] },
  { name: 'Weekend Reset', description: 'Get chores done early and make space for a quiet evening.', tasks: [
    ['Clear clutter', 'Put one thing away', 13],
    ['Get groceries', 'Check the fridge', 16],
    ['Plan next week', 'Open your calendar', 19],
    ['Read for fun', 'Pick a book', 22],
    ['Stretch', 'Roll out a mat', 23],
  ] },
];

export function planTasks(plan: Plan): TaskDefinition[] {
  const tasks = scenarios[plan.scenario]?.tasks;
  return TASK_DEFINITIONS.map((def, i) => {
    const row = tasks?.[i];
    const task = row ? { ...def, title: row[0], firstStep: row[1],
      deadlineMin: row[2] * 60, deadlineLabel: (row[2] % 12 || 12) + (row[2] >= 12 ? ' PM' : ' AM') } : def;
    if (i || !plan.title.trim() || !plan.step.trim()) return task;
    return { ...task, title: plan.title.trim().slice(0, 24), firstStep: plan.step.trim().slice(0, 32) };
  });
}
