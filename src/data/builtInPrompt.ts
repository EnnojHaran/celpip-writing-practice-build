import type { PracticePrompt } from '../types';

export const BUILT_IN_INTERCOM_PROMPT: PracticePrompt = {
  id: 'built-in-intercom-task1',
  taskType: 'task1',
  title: 'Apartment Entrance Intercom Repair',
  source: 'built-in',
  topic: 'Building intercom malfunction',
  recipient: 'Building Property Manager',
  scenario:
    'The main entrance intercom system in your apartment building has stopped working properly for the past ten days. Visitors cannot buzz your suite, and the audio speaker only produces static.',
  items: [
    'Describe the intercom malfunction and explain what needs to be repaired.',
    'Explain the daily impacts this problem is causing for you and your household.',
    'State the specific action and timeline you would like the property manager to take.',
  ],
  instruction:
    'Write an email to the building property manager in about 150–200 words addressing all three points clearly and politely.',
};
