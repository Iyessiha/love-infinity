-- Pixels supplémentaires (Snapchat, Pinterest, LinkedIn, X, Microsoft UET) et plusieurs codes personnalisés.
alter table public.config_pixels
  add column if not exists snapchat_pixel_id text,
  add column if not exists pinterest_tag_id text,
  add column if not exists linkedin_partner_id text,
  add column if not exists x_pixel_id text,
  add column if not exists microsoft_uet_id text,
  add column if not exists codes_personnalises jsonb not null default '[]'::jsonb;

-- Le script unique existant devient le premier code de la liste (puis on vide l'ancien champ).
update public.config_pixels
set codes_personnalises = jsonb_build_array(jsonb_build_object('nom', 'Script existant', 'code', script_personnalise, 'actif', true)),
    script_personnalise = null
where script_personnalise is not null and codes_personnalises = '[]'::jsonb;
