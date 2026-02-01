-- Create a table for user settings
create table user_settings (
  user_id uuid references auth.users not null primary key,
  groq_api_key text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table user_settings enable row level security;

-- Create Policy: Users can only select their own settings
create policy "Users can select their own settings"
  on user_settings for select
  using (auth.uid() = user_id);

-- Create Policy: Users can insert/update their own settings
create policy "Users can insert their own settings"
  on user_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own settings"
  on user_settings for update
  using (auth.uid() = user_id);
