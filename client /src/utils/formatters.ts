/**
 * Դինամիկ հաշվում է օգտատիրոջ անվան սկզբնատառերը՝ վերացնելով hardcoded 'US'-ը։
 * - "Armen Yeghiazaryan" -> "AY"
 * - "Armen" -> "AR"
 * - Դատարկ/անվավեր տեքստ -> "U"
 */
export const getUserInitials = (name?: string | null): string => {
  if (!name) return 'U';

  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Վերածում է ISO timestamp-ը ընթեռնելի կարճ ժամանակի ("Just now", "12m ago", "3h ago", "2d ago")։
 */
export const formatRelativeTime = (isoDate: string): string => {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return '';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp));
};