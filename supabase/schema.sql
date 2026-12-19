-- Supabase SQL Editor에서 실행하세요.
create table classes (
  code text primary key,
  teacher_id uuid not null default auth.uid() references auth.users(id),
  name text not null,
  menu jsonb not null,
  rubric jsonb not null,
  created_at timestamptz default now()
);
create table students (
  id uuid primary key default gen_random_uuid(),
  class_code text not null references classes(code) on delete cascade,
  number int not null,
  name text not null,
  unique (class_code, number)
);
create table records (
  id uuid primary key default gen_random_uuid(),
  class_code text not null references classes(code) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  kind text not null,
  payload jsonb not null,
  published boolean not null default false,
  created_at timestamptz default now()
);
create table group_results (
  id uuid primary key default gen_random_uuid(),
  class_code text not null references classes(code) on delete cascade,
  group_code text not null,
  tubes jsonb not null,
  note text default '',
  submitted_by text,
  updated_at timestamptz default now(),
  unique (class_code, group_code)
);
create table scores (
  class_code text not null references classes(code) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  rubric_key text not null,
  level int not null,
  memo text default '',
  primary key (class_code, student_id, rubric_key)
);

alter table classes enable row level security;
alter table students enable row level security;
alter table records enable row level security;
alter table group_results enable row level security;
alter table scores enable row level security;

-- 교사(로그인한 사용자): 자기 학급 전체 권한
create policy t_classes on classes for all to authenticated using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy t_students on students for all to authenticated using (exists (select 1 from classes c where c.code = class_code and c.teacher_id = auth.uid()));
create policy t_records on records for all to authenticated using (exists (select 1 from classes c where c.code = class_code and c.teacher_id = auth.uid()));
create policy t_groups on group_results for all to authenticated using (exists (select 1 from classes c where c.code = class_code and c.teacher_id = auth.uid()));
create policy t_scores on scores for all to authenticated using (exists (select 1 from classes c where c.code = class_code and c.teacher_id = auth.uid()));

-- 학생(비로그인, anon): 학급 코드를 아는 경우에만 사용. 점수는 접근 불가.
-- 주의: 학급 코드는 비밀번호 수준의 보안이 아닙니다. 수업용 도구이며 민감정보(주민번호 등)를 입력하지 마세요.
create policy s_classes on classes for select to anon using (true);
create policy s_students_sel on students for select to anon using (true);
create policy s_students_ins on students for insert to anon with check (true);
create policy s_records_sel on records for select to anon using (true);
create policy s_records_ins on records for insert to anon with check (published = false);
create policy s_groups_sel on group_results for select to anon using (true);
create policy s_groups_ins on group_results for insert to anon with check (true);
create policy s_groups_upd on group_results for update to anon using (true);

create index on records (class_code, student_id);
