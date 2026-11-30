-- Thèmes Premium à motifs : sahel, zellige, berbere, vagues, batik, pivoine, damas, emeraude, mandala, kente
create or replace function public.maj_style(p_theme text, p_prompts jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q jsonb;
  ids text[] := array['dimanche','rire','simple','voyage','plat','qualite','fierte','rdv'];
  vus text[] := '{}';
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if p_theme not in ('classique','nuit','or','soleil','lagune','kente','bogolan','wax','gentleman',
                     'sahel','zellige','berbere','vagues','batik','pivoine','damas','emeraude','mandala') then raise exception 'theme_inconnu'; end if;
  if p_theme <> 'classique' and not public.est_premium(auth.uid()) then raise exception 'premium_requis'; end if;
  if jsonb_typeof(p_prompts) <> 'array' or jsonb_array_length(p_prompts) > 3 then raise exception 'questions_invalides'; end if;
  for q in select * from jsonb_array_elements(p_prompts) loop
    if not (q->>'q' = any (ids)) or q->>'q' = any (vus) then raise exception 'questions_invalides'; end if;
    if length(btrim(coalesce(q->>'a', ''))) not between 1 and 160 then raise exception 'questions_invalides'; end if;
    vus := vus || (q->>'q');
  end loop;
  update public.profiles
     set theme = p_theme,
         prompts = (select coalesce(jsonb_agg(jsonb_build_object('q', e->>'q', 'a', btrim(e->>'a'))), '[]'::jsonb) from jsonb_array_elements(p_prompts) e)
   where id = auth.uid();
end $$;
