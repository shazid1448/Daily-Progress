// name:type, "!" = required. Drives both API validation and the UI forms.
const spec = {
  tasks: 'title:text! due_date:date! due_time:time priority:High|Medium|Low status:Pending|In_Progress|Completed category_id:@categories goal_id:@goals',
  categories: 'name:text!',
  habits: 'name:text!',
  habit_logs: 'habit_id:@habits! log_date:date!',
  subjects: 'name:text! daily_goal_minutes:num',
  study_sessions: 'subject_id:@subjects! study_date:date! minutes:num!',
  goals: 'title:text! start_date:date term:short|long deadline:date progress:num status:active|completed|paused',
  milestones: 'goal_id:@goals! title:text! done:check',
  notes: 'title:text! subject:text tag:Note|Important|Formula|Vocabulary|Question|Exam pinned:check body:long! updated:date',
  events: 'title:text! event_date:date! event_time:time important:check',
  journal_entries: 'entry_date:date! mood:Great|Good|Okay|Low notes:long achievements:long learned:long problems:long tomorrow:long',
};
export const resources = Object.fromEntries(Object.entries(spec).map(([table, s]) => [table, s.split(' ').map((part) => {
  const [name, raw] = part.split(':');
  const type = raw.replace('!', '');
  const field = { name, type, required: raw.endsWith('!') };
  if (type.startsWith('@')) Object.assign(field, { type: 'ref', ref: type.slice(1) });
  if (type.includes('|')) Object.assign(field, { type: 'select', options: type.split('|').map((o) => o.replace('_', ' ')) });
  return field;
})]));
