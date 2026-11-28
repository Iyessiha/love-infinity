-- Hygiène : un visiteur non connecté ne peut plus appeler ces fonctions.
revoke execute on function public.ajouter_story(text) from public, anon;
revoke execute on function public.messages_reponse_valide() from public, anon, authenticated;
