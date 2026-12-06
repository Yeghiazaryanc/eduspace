const YOUTUBE_ID_REGEX =
  /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;

export const extractYouTubeVideoId = (url: string | null | undefined): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const match = trimmed.match(YOUTUBE_ID_REGEX);
  const candidate = match?.[2]?.trim();
  return candidate && candidate.length === 11 ? candidate : null;
};

export const getYouTubeEmbedUrl = (url: string | null): string | null => {
  const videoId = extractYouTubeVideoId(url);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
};