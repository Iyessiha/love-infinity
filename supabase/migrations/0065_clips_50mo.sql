-- Vidéos jusqu'à 60 s (stories 24 h, posts du Fil 7 j) : le bucket privé `clips` passe de 12 Mo à 50 Mo,
-- le temps d'un clip téléphonique d'une minute filmé en 1080p.
-- Au-delà de 60 s comme au-delà de 50 Mo, la vidéo est découpée et ré-encodée dans le navigateur
-- (lib/video.ts : 720p, ~2 Mb/s, une minute ≈ 15 Mo) avant l'envoi ; les MIME restent mp4 / webm / quicktime.
update storage.buckets
   set file_size_limit = 52428800
 where id = 'clips';
