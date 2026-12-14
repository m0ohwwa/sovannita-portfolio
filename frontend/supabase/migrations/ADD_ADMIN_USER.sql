-- 1. បង្កើតតារាង admins (ប្រសិនបើមិនទាន់មាន)
create table if not exists public.admins (
  id         bigint generated always as identity primary key, -- លេខសម្គាល់ row
  uid        uuid not null unique references auth.users(id) on delete cascade, -- UID ពី Authentication
  email      text not null unique,                             -- email របស់ admin
  created_at timestamptz not null default now()                -- ពេលវេលាបង្កើត
);

-- 2. បញ្ចូល admin ច្រើននាក់ พร้อม UID និង email
insert into public.admins (uid, email) values
  ('UID', 'sovannita188780@gmail.com'),
  ('UID', 'recycle188780@gmail.com'),
  ('uid', 'blackpink188780@gmail.com'),
  ('UID', 'txt188780@gmail.com')
on conflict do nothing; -- បើ uid ឬ email មានរួចហើយ នឹងរំលង

-- 3. មើលបញ្ជី admin ទាំងអស់
select * from public.admins order by id;