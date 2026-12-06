import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Send, Loader2, MessageSquare } from 'lucide-react';
import { api } from '../services/api';
import { getUserInitials, formatRelativeTime } from '../utils/formatters';
import type { Comment } from '../types';

interface LessonDiscussionTabProps {
  courseId: number;
  canComment: boolean;
  onCommentCountChange?: (newCount: number) => void;
}

const PAGE_SIZE = 10;

interface CommentsApiResponse {
  comments?: Comment[];
  data?: Comment[];
  hasMore?: boolean;
  total?: number;
}

const isCanceledError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; name?: string };
  return (
    err.code === 'ERR_CANCELED' ||
    err.name === 'CanceledError' ||
    err.name === 'AbortError'
  );
};

export const LessonDiscussionTab: React.FC<LessonDiscussionTabProps> = ({
  courseId,
  canComment,
  onCommentCountChange,
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [content, setContent] = useState<string>('');
  const [isPosting, setIsPosting] = useState<boolean>(false);

  const parseCommentsResponse = (
    payload: Comment[] | CommentsApiResponse
  ): { items: Comment[]; more: boolean; total?: number } => {
    if (Array.isArray(payload)) {
      return { items: payload, more: false };
    }
    const items = payload.comments ?? payload.data ?? [];
    const more =
      typeof payload.hasMore === 'boolean'
        ? payload.hasMore
        : items.length === PAGE_SIZE;
    return { items, more, total: payload.total };
  };

  useEffect(() => {
    const controller = new AbortController();

    const loadInitial = async () => {
      setIsLoading(true);
      setPage(1);

      try {
        const res = await api.get<Comment[] | CommentsApiResponse>(
          `/api/courses/${courseId}/comments`,
          {
            params: { page: 1, limit: PAGE_SIZE },
            signal: controller.signal,
          }
        );
        const parsed = parseCommentsResponse(res.data);
        setComments(parsed.items);
        setHasMore(parsed.more);
        if (typeof parsed.total === 'number') {
          onCommentCountChange?.(parsed.total);
        }
      } catch (err) {
        if (isCanceledError(err)) return;
        console.error('Failed to load comments:', err);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadInitial();

    return () => controller.abort();
  }, [courseId, onCommentCountChange]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;

    const nextPage = page + 1;
    setIsLoadingMore(true);

    try {
      const res = await api.get<Comment[] | CommentsApiResponse>(
        `/api/courses/${courseId}/comments`,
        {
          params: { page: nextPage, limit: PAGE_SIZE },
        }
      );
      const parsed = parseCommentsResponse(res.data);
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const uniqueNew = parsed.items.filter((c) => !seen.has(c.id));
        return [...prev, ...uniqueNew];
      });
      setHasMore(parsed.more);
      setPage(nextPage);
    } catch {
      toast.error('Failed to load more comments.');
    } finally {
      setIsLoadingMore(false);
    }
  }, [courseId, hasMore, isLoadingMore, page]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || isPosting || !canComment) return;

    setIsPosting(true);
    try {
      const res = await api.post<Comment | { comment?: Comment }>(
        `/api/courses/${courseId}/comments`,
        { content: trimmed }
      );
      const created: Comment | undefined =
        'comment' in res.data && res.data.comment
          ? res.data.comment
          : (res.data as Comment);

      if (created && created.id) {
        setComments((prev) => [created, ...prev]);
        onCommentCountChange?.(comments.length + 1);
      }
      setContent('');
      toast.success('Comment posted');
    } catch {
      toast.error('Failed to post comment.');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      {canComment && (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <label htmlFor="lesson-comment-input" className="sr-only">
            Add a comment to the course discussion
          </label>
          <textarea
            id="lesson-comment-input"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ask a question or share an insight about this lesson..."
            className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500 dark:focus:bg-zinc-900 dark:focus:ring-indigo-500/20"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!content.trim() || isPosting}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {isPosting ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>Post Comment</span>
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-zinc-100 p-4 dark:border-zinc-800/80"
            >
              <div className="h-3.5 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="mt-2.5 h-3.5 w-full rounded bg-zinc-100 dark:bg-zinc-800/70" />
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 py-10 text-center dark:border-zinc-800">
          <MessageSquare
            className="h-5 w-5 text-zinc-400 dark:text-zinc-500"
            strokeWidth={1.75}
          />
          <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No discussion comments yet
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Start the conversation by posting the first question or note.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {comment.avatar_url ? (
                    <img
                      src={comment.avatar_url}
                      alt={comment.author_name}
                      className="h-7 w-7 rounded-full border border-zinc-200 object-cover dark:border-zinc-800"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-[11px] font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      {getUserInitials(comment.author_name)}
                    </span>
                  )}
                  <span className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                    {comment.author_name}
                  </span>
                </div>

                {comment.created_at && (
                  <span className="text-xs text-zinc-400 tabular-nums dark:text-zinc-500">
                    {formatRelativeTime(comment.created_at)}
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-zinc-700 whitespace-pre-line dark:text-zinc-300">
                {comment.content}
              </p>
            </div>
          ))}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => void handleLoadMore()}
                disabled={isLoadingMore}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isLoadingMore && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                )}
                <span>Load More</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};