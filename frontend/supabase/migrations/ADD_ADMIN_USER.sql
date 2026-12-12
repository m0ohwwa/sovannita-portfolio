-- 1. បង្កើតតារាង admin_users ប្រសិនបើមិនទាន់មាន
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

-- 2. បញ្ចូល admin ដោយប្រើ User UID ពី Supabase Auth ដោយស្វ័យប្រវត្តិ
insert into public.admin_users (user_id, email)
select u.id, lower(u.email)
from auth.users u
where lower(u.email) in (
  'sovannita188780@gmail.com',
  'recycle188780@gmail.com',
  'blackpink188780@gmail.com',
  'txt188780@gmail.com'
)
on conflict (user_id) do update
set email = excluded.email;

-- 3. ពិនិត្យថាបានកត់ត្រា admin រួចហើយ
select au.user_id, au.email, au.created_at
from public.admin_users au
where lower(au.email) in (
  'sovannita188780@gmail.com',
  'recycle188780@gmail.com',
  'blackpink188780@gmail.com',
  'txt188780@gmail.com'
)
order by au.created_at;