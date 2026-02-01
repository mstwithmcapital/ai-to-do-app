-- Add deleted_at column for soft deletes
alter table public.tasks add column deleted_at timestamp with time zone;

-- Update the delete policy to allow soft deletes (updates to deleted_at)
create policy "Users can soft delete their own tasks"
  on public.tasks for update
  using (auth.uid() = user_id);

-- Optional: If you want to allow "hard" delete only for Trash, you can keep the delete policy.
-- But for "Recycle Bin", we usually just filter out where deleted_at IS NOT NULL.
