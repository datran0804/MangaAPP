-- MangaApp Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query

-- 1. Bảng profiles (tự động tạo khi user đăng ký)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  display_name text,
  avatar_url text,
  bio text default '',
  favorite_genres text[] default array['Action', 'Fantasy', 'Sci-Fi'],
  reader_background text default 'paper',
  reader_mode text default 'webtoon',
  auto_hide_toolbar boolean default true,
  app_theme text default 'system',
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger tự tạo profile khi có user mới đăng ký
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    split_part(new.email, '@', 1),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Bảng bookmarks (truyện đã lưu)
create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  manga_id text not null,
  title text not null,
  cover_url text default '',
  primary_genre text default 'Manga',
  status text default 'ongoing',
  created_at timestamptz default now(),
  primary key (user_id, manga_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists "Users can view own bookmarks" on public.bookmarks;
create policy "Users can view own bookmarks"
  on public.bookmarks for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own bookmarks" on public.bookmarks;
create policy "Users can insert own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own bookmarks" on public.bookmarks;
create policy "Users can update own bookmarks"
  on public.bookmarks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own bookmarks" on public.bookmarks;
create policy "Users can delete own bookmarks"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- 3. Bảng reading_history (lịch sử đọc & tiến độ chương)
create table if not exists public.reading_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  manga_id text not null,
  chapter_id text not null,
  chapter_label text not null,
  manga_title text default '',
  cover_url text default '',
  read_chapter_ids text[] default '{}',
  updated_at timestamptz default now(),
  primary key (user_id, manga_id)
);

alter table public.reading_history enable row level security;

drop policy if exists "Users can view own reading history" on public.reading_history;
create policy "Users can view own reading history"
  on public.reading_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can upsert own reading history" on public.reading_history;
create policy "Users can upsert own reading history"
  on public.reading_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own reading history" on public.reading_history;
create policy "Users can update own reading history"
  on public.reading_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own reading history" on public.reading_history;
create policy "Users can delete own reading history"
  on public.reading_history for delete
  using (auth.uid() = user_id);

-- 4. Cấp quyền cho role authenticated & anon thao tác qua PostgREST (kết hợp RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.bookmarks to authenticated;
grant select, insert, update, delete on public.reading_history to authenticated;

-- 5. Storage bucket cho ảnh đại diện (avatars)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly accessible" on storage.objects;
create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
