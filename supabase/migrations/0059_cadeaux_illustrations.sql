-- 0059 : catalogue de cadeaux illustré et gros cadeaux.
--  • Chaque code du catalogue correspond à un visuel sticker 3D (WebP) dans public/cadeaux/<code>-640.webp et <code>-192.webp,
--    produit par scripts/cadeaux-images.mjs ; à défaut d'illustration, le client affiche l'emoji associé au code.
--  • Gamme étendue jusqu'à 50 000 FCFA : le plafond anti-fraude quotidien passe de 10 000 à 50 000 FCFA
--    (la limite de 5 cadeaux par jour et la part plateforme de 20 % sont inchangées).

insert into public.cadeaux_catalogue (code, nom, prix_xof, icone, ordre) values
  ('papillon', 'Papillon', 1500, 'papillon', 3),
  ('renard', 'Renard', 3000, 'renard', 5),
  ('couronne', 'Couronne', 7500, 'couronne', 7),
  ('baleine', 'Baleine galactique', 10000, 'baleine', 8),
  ('dragon', 'Dragon galactique', 20000, 'dragon', 9),
  ('phenix', 'Phénix', 30000, 'phenix', 10),
  ('licorne', 'Licorne galactique', 50000, 'licorne', 11)
on conflict (code) do nothing;

-- Ordre complet par prix croissant (les quatre premiers cadeaux étaient 1, 2, 3, 4).
update public.cadeaux_catalogue set ordre = v.ordre
  from (values ('rose', 1), ('coeur', 2), ('bouquet', 4), ('parfum', 6)) as v(code, ordre)
  where public.cadeaux_catalogue.code = v.code;

-- Plafond relevé uniquement s'il porte encore la valeur par défaut (ne pas écraser un réglage admin).
update public.parametres set valeur = 50000, modifie_le = now()
  where cle = 'cadeau_plafond_xof_jour' and valeur = 10000;
