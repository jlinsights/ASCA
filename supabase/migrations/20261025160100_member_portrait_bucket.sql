-- Configuration seed, separate from the additive schema migration.
-- Private forever: public URLs must never bypass visibility checks.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('artist-profile-images', 'artist-profile-images', false, 3145728, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;
