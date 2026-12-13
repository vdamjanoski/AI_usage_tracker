-- =====================================================================
-- AI Usage Tracker: sample data (12 use cases across 5 departments)
--
-- Run AFTER schema.sql, and AFTER at least one person has signed up in
-- the app (use cases must belong to a real user). With several sign-ups,
-- the sample use cases are spread across all of them.
--
-- Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run
-- =====================================================================

do $$
declare
  user_ids uuid[];
  n        int;
begin
  select array_agg(id order by created_at) into user_ids from public.profiles;

  if user_ids is null then
    raise exception 'No users yet. Sign up at least one account in the app, then run seed.sql again.';
  end if;

  n := array_length(user_ids, 1);

  insert into public.use_cases
    (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, category, created_at)
  select
    user_ids[((s.i - 1) % n) + 1],
    s.title,
    s.problem,
    s.tool,
    d.id,
    s.hours,
    s.status,
    s.comment,
    s.category,
    now() - (s.i || ' days')::interval
  from (values
    (1,  'Code review summaries',          'Reviewing long pull requests takes a lot of time. AI summarises the diff and points out risky changes first.', 'Claude',  'Engineering',      4.0, 'In use',   'Great result, roll out to the whole team.', 'Coding'),
    (2,  'Unit test generation',           'Writing boilerplate unit tests for new services is slow and often skipped.',                                   'Copilot', 'Engineering',      3.0, 'In use',   null, 'Coding'),
    (3,  'Incident post-mortem drafts',    'Writing post-mortems from chat logs and timelines takes hours after every incident.',                          'ChatGPT', 'Engineering',      1.5, 'Testing',  'Check that no customer data goes into the prompt.', 'Writing'),
    (4,  'Social media post drafts',       'The team writes 20+ posts a week for different channels from the same campaign brief.',                        'ChatGPT', 'Marketing',        5.0, 'In use',   null, 'Writing'),
    (5,  'Campaign image ideas',           'Finding visual concepts for campaigns needs many rounds with the designer.',                                   'Gemini',  'Marketing',        2.0, 'Idea',     null, 'Other'),
    (6,  'SEO blog outlines',              'Researching keywords and structuring blog posts takes most of the writing time.',                              'Claude',  'Marketing',        3.5, 'Testing',  null, 'Research'),
    (7,  'Personalised follow-up emails',  'Sales reps write follow-up emails after every call; most are nearly the same.',                                'Claude',  'Sales',            6.0, 'In use',   'Clear win. Please share the prompt template.', 'Writing'),
    (8,  'Call notes to CRM',              'Copying call notes into the CRM by hand is slow and often incomplete.',                                        'Copilot', 'Sales',            2.5, 'Rejected', 'The CRM vendor is shipping this built in next quarter.', 'Automation'),
    (9,  'Support reply suggestions',      'Agents answer the same questions many times a day and have to look up the knowledge base each time.',          'ChatGPT', 'Customer Support', 8.0, 'In use',   null, 'Customer support'),
    (10, 'Ticket tagging',                 'Incoming tickets are tagged by hand before they can be routed to the right team.',                             'Other',   'Customer Support', 3.0, 'Testing',  null, 'Customer support'),
    (11, 'Invoice data extraction',        'Invoice details from PDFs are typed into the accounting system by hand.',                                      'Gemini',  'Finance',          4.5, 'In use',   null, 'Automation'),
    (12, 'Monthly report commentary',      'Writing the narrative for the monthly finance report takes a full day.',                                       'Claude',  'Finance',          2.0, 'Idea',     null, 'Analysis')
  ) as s(i, title, problem, tool, dept, hours, status, comment, category)
  join public.departments d on d.name = s.dept;
end $$;
