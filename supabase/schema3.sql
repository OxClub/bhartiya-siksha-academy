-- schema.sql aur schema2.sql ke baad ek baar chalayein
alter table profiles add column class text check(class=any(array['class-6','class-7','class-8','class-9','class-10','class-11','class-12','jee','neet']));
create or replace function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id,name,class) values(new.id,left(new.raw_user_meta_data->>'name',80),case when new.raw_user_meta_data->>'class'=any(array['class-6','class-7','class-8','class-9','class-10','class-11','class-12','jee','neet']) then new.raw_user_meta_data->>'class' end); return new; end$$;
create function set_class(c text) returns void language sql security definer set search_path=public as $$update profiles set class=c where id=auth.uid() and class is null$$;
create function sees(c text) returns boolean language sql stable security definer set search_path=public as $$select coalesce((select role<>'student' or class=c from profiles where id=auth.uid()),false)$$;
create policy as_class on assignments as restrictive for select using(sees(course));
create policy t_class on tests as restrictive for select using(sees(course));
create policy s_class on submissions as restrictive for insert with check(exists(select 1 from assignments a where a.id=assignment_id and sees(a.course)));
create or replace function get_test(tid bigint) returns table(id bigint,q text,options text[]) language sql security definer set search_path=public as $$select x.id,x.q,x.options from questions x join tests t on t.id=x.test_id where t.id=tid and t.published and sees(t.course) order by x.id$$;
create or replace function submit_test(tid bigint, ans jsonb) returns text language plpgsql security definer set search_path=public as $$declare s int; n int; begin
 if not exists(select 1 from tests where id=tid and published and sees(course)) then raise exception 'Not allowed'; end if;
 select count(*) filter(where ans->>(id::text)=correct::text), count(*) into s,n from questions where test_id=tid;
 insert into attempts values(tid,auth.uid(),my_name(),s,n); return s||'/'||n; end$$;
