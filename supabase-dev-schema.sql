create table public.wa_classes (
  code text primary key check (code=lower(code)),
  title text not null,
  course_type text not null check (course_type in ('employee','marketing','legacy')),
  workbook_path text not null check (workbook_path like '/%' and workbook_path not like '//%'),
  signup_open boolean not null default false
);
create table public.wa_students (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  created_at timestamptz not null default now()
);
create table public.wa_enrollments (
  student_id uuid not null references public.wa_students(id),
  class_code text not null references public.wa_classes(code),
  registered_on date not null default (now() at time zone 'Asia/Seoul')::date,
  active boolean not null default true,
  primary key(student_id,class_code)
);
create index wa_enrollments_class_idx on public.wa_enrollments(class_code);
create table public.wa_sessions (
  token_hash text primary key,
  student_id uuid not null,
  class_code text not null,
  expires_at timestamptz not null,
  foreign key(student_id,class_code) references public.wa_enrollments(student_id,class_code)
);
create index wa_sessions_enrollment_idx on public.wa_sessions(student_id,class_code);
create table public.wa_rate_limits (
  bucket text primary key, attempts integer not null, since timestamptz not null
);
alter table public.wa_classes enable row level security;
alter table public.wa_students enable row level security;
alter table public.wa_enrollments enable row level security;
alter table public.wa_sessions enable row level security;
alter table public.wa_rate_limits enable row level security;
revoke all on public.wa_classes,public.wa_students,public.wa_enrollments,public.wa_sessions,public.wa_rate_limits from public,anon,authenticated;
grant select,insert,update,delete on public.wa_classes,public.wa_students,public.wa_enrollments,public.wa_sessions,public.wa_rate_limits to service_role;

create function public.wa_test_auth(p_action text,p_class text,p_code_hash text,p_token_hash text,p_bucket text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.wa_classes%rowtype; s uuid; d date; n integer;
begin
  if p_action not in ('login','register') then return jsonb_build_object('success',false); end if;
  insert into public.wa_rate_limits(bucket,attempts,since) values(p_bucket,1,now())
    on conflict(bucket) do update set attempts=case when public.wa_rate_limits.since < now()-interval '10 minutes' then 1 else public.wa_rate_limits.attempts+1 end,
      since=case when public.wa_rate_limits.since < now()-interval '10 minutes' then now() else public.wa_rate_limits.since end
    returning attempts into n;
  if n>15 then return jsonb_build_object('success',false,'message','잠시 후 다시 시도해 주세요.'); end if;
  select * into c from public.wa_classes where code=p_class;
  if not found then return jsonb_build_object('success',false,'message','클래스 ID 또는 개인접속코드를 확인해 주세요.'); end if;
  if p_action='register' then
    if not c.signup_open then return jsonb_build_object('success',false,'message','가입이 종료된 과정입니다.'); end if;
    insert into public.wa_students(code_hash) values(p_code_hash) on conflict(code_hash) do nothing returning id into s;
    if s is null then return jsonb_build_object('success',false,'message','이미 사용 중인 개인접속코드입니다.'); end if;
    insert into public.wa_enrollments(student_id,class_code) values(s,c.code);
  else
    select id into s from public.wa_students where code_hash=p_code_hash;
  end if;
  select registered_on into d from public.wa_enrollments where student_id=s and class_code=c.code and active;
  if not found then return jsonb_build_object('success',false,'message','클래스 ID 또는 개인접속코드를 확인해 주세요.'); end if;
  insert into public.wa_sessions(token_hash,student_id,class_code,expires_at) values(p_token_hash,s,c.code,now()+interval '8 hours');
  return jsonb_build_object('success',true,'classCode',c.code,'title',c.title,'workbookPath',c.workbook_path,'registrationDate',d);
end $$;
revoke execute on function public.wa_test_auth(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.wa_test_auth(text,text,text,text,text) to service_role;

create function public.wa_test_session(p_token_hash text,p_logout boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
  if p_logout then
    delete from public.wa_sessions where token_hash=p_token_hash;
    return jsonb_build_object('success',true);
  end if;
  select jsonb_build_object('success',true,'classCode',c.code,'title',c.title,'workbookPath',c.workbook_path,'registrationDate',e.registered_on) into result
    from public.wa_sessions ss join public.wa_enrollments e on e.student_id=ss.student_id and e.class_code=ss.class_code
    join public.wa_classes c on c.code=e.class_code
    where ss.token_hash=p_token_hash and ss.expires_at>now() and e.active;
  return coalesce(result,jsonb_build_object('success',false,'message','세션이 종료되었습니다.'));
end $$;
revoke execute on function public.wa_test_session(text,boolean) from public,anon,authenticated;
grant execute on function public.wa_test_session(text,boolean) to service_role;

insert into public.wa_classes(code,title,course_type,workbook_path,signup_open) values
('test-biz-01','직장인 무기 과정 (테스트)','employee','/workshop01/01_wamingup.html',true),
('test-biz-02','직장인 GPT Work (테스트)','employee','/gptwork/01_wamingup.html',true),
('test-biz-03','직장인 AI 2026.12 (테스트)','employee','/bizpro/pro_2612/index.html',true),
('test-mkt-01','마케터 AI (테스트)','marketing','/workshop02/index.html',true);