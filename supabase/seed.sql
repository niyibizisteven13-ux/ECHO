-- Sample content for local development. Run after creating at least one user in Supabase Auth.
-- Replace the uuid below with that user's id, or run: select id from auth.users limit 1;
do $$
declare uid uuid := (select id from auth.users order by created_at limit 1);
begin
  if uid is null then raise notice 'Create a user first'; return; end if;
  update profiles set role = 'contributor' where id = uid;
  insert into posts (author, title, body, category, area, kind) values
    (uid, 'Moto riders lose money because fuel prices change daily', 'Riders fill up without knowing the price at the next station, so they overpay most weeks in Kigali.', 'transport', 'Kigali', 'need'),
    (uid, 'No clean water near our street in Gikondo', 'Women walk far every morning to fetch water.', 'water', 'Gikondo', 'need'),
    (uid, 'Market sellers lose tomatoes because they spoil before sunset', 'Small sellers have no cool place to keep stock.', 'food', 'Nyamirambo', 'need');
end $$;
