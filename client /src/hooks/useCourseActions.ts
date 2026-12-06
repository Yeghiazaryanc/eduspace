import { useEffect, useState } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';

export const useCourseActions = (
  courseId: number,
  initialIsLiked: boolean,
  initialLikesCount: number
) => {
  const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
  const [likesCount, setLikesCount] = useState<number>(initialLikesCount);
  const [isLikeLoading, setIsLikeLoading] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  useEffect(() => {
    setIsLiked(initialIsLiked);
    setLikesCount(initialLikesCount);
  }, [initialIsLiked, initialLikesCount]);

  const toggleLike = async (userRole?: string) => {
    if (isLikeLoading || !userRole) return;

    const previousIsLiked = isLiked;
    const previousLikesCount = likesCount;

    setIsLiked(!previousIsLiked);
    setLikesCount(
      previousIsLiked ? Math.max(0, previousLikesCount - 1) : previousLikesCount + 1
    );
    setIsLikeLoading(true);

    try {
      await api.post(`/api/courses/${courseId}/like`);
    } catch {
      setIsLiked(previousIsLiked);
      setLikesCount(previousLikesCount);
      toast.error('Failed to update like status.');
    } finally {
      setIsLikeLoading(false);
    }
  };

  const deleteCourse = async (onSuccess?: (id: number) => void) => {
    if (isDeleting) return;

    if (
      !window.confirm(
        'Are you sure you want to delete this course? All related data will be lost.'
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      await api.delete(`/api/courses/${courseId}`);
      toast.success('Course deleted successfully.');

      if (onSuccess) {
        onSuccess(courseId);
      } else {
        setIsDeleting(false);
      }
    } catch {
      toast.error('Failed to delete course.');
      setIsDeleting(false);
    }
  };

  return {
    isLiked,
    likesCount,
    isLikeLoading,
    isDeleting,
    toggleLike,
    deleteCourse,
  };
};