-- Tutoriel rendu obligatoire : il se rejoue pour tous les comptes (y compris les anciens), une seule fois.
-- tuto_termine() remet tuto_vu à true à la fin du tour.
update public.profiles set tuto_vu = false;
