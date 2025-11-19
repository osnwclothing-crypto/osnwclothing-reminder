-- Edit this file and replace <YOUR_USER_ID> with the Supabase user's id
-- Then run this SQL in Supabase SQL editor or via psql

INSERT INTO public.user_roles (user_id, role)
VALUES ('<YOUR_USER_ID>', 'admin')
ON CONFLICT DO NOTHING;
