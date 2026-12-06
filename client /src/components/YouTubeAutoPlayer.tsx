import React, { useEffect, useRef, useState } from 'react';
import { extractYouTubeVideoId } from '../utils/helpers';

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YTPlayerEvent {
  data: number;
  target: YTPlayerInstance;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubeAutoPlayerProps {
  lessonId: number;
  videoUrl: string | null;
  title: string;
  isCompleted: boolean;
  canAutoComplete: boolean;
  onAutoComplete: (lessonId: number) => Promise<boolean> | void;
  onProgressUpdate?: (percentWatched: number) => void;
}

const AUTO_COMPLETE_THRESHOLD = 0.9; // 90%
const CHECK_INTERVAL_MS = 1500;

let apiScriptPromise: Promise<YTNamespace> | null = null;

const loadYouTubeIframeAPI = (): Promise<YTNamespace> => {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiScriptPromise) {
    return apiScriptPromise;
  }

  apiScriptPromise = new Promise<YTNamespace>((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') {
        previousCallback();
      }
      if (window.YT) {
        resolve(window.YT);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return apiScriptPromise;
};

export const YouTubeAutoPlayer: React.FC<YouTubeAutoPlayerProps> = ({
  lessonId,
  videoUrl,
  title,
  isCompleted,
  canAutoComplete,
  onAutoComplete,
  onProgressUpdate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Պահվում է միայն ըստ lessonId-ի. զրոյանում է միայն lessonId փոխվելիս (ոչ StrictMode unmount-ում)
  const triggeredForLessonRef = useRef<boolean>(false);
  const lastTrackedLessonIdRef = useRef<number | null>(null);

  const onAutoCompleteRef = useRef(onAutoComplete);
  const onProgressUpdateRef = useRef(onProgressUpdate);
  const canAutoCompleteRef = useRef(canAutoComplete);
  const isCompletedRef = useRef(isCompleted);

  onAutoCompleteRef.current = onAutoComplete;
  onProgressUpdateRef.current = onProgressUpdate;
  canAutoCompleteRef.current = canAutoComplete;
  isCompletedRef.current = isCompleted;

  const [playerError, setPlayerError] = useState<boolean>(false);

  const videoId = extractYouTubeVideoId(videoUrl);

  useEffect(() => {
    if (lastTrackedLessonIdRef.current !== lessonId) {
      lastTrackedLessonIdRef.current = lessonId;
      triggeredForLessonRef.current = false;
    }

    setPlayerError(false);
    onProgressUpdateRef.current?.(isCompletedRef.current ? 100 : 0);

    const clearPolling = () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };

    if (!videoId || !containerRef.current) {
      return () => {
        clearPolling();
      };
    }

    let isCancelled = false;

    const triggerCompletionIfNeeded = () => {
      if (isCancelled || triggeredForLessonRef.current) return;
      if (!canAutoCompleteRef.current || isCompletedRef.current) return;

      triggeredForLessonRef.current = true;

      Promise.resolve(onAutoCompleteRef.current(lessonId))
        .then((succeeded) => {
          if (succeeded === false && !isCancelled) {
            // Սերվերային/ցանցային սխալի դեպքում թույլ ենք տալիս հաջորդ tick-ին կամ ENDED-ին կրկին փորձել
            triggeredForLessonRef.current = false;
          }
        })
        .catch(() => {
          if (!isCancelled) {
            triggeredForLessonRef.current = false;
          }
        });
    };

    const evaluateWatchProgress = (player: YTPlayerInstance) => {
      try {
        const duration = player.getDuration();
        const currentTime = player.getCurrentTime();

        if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime)) {
          return;
        }

        const ratio = Math.min(1, Math.max(0, currentTime / duration));
        const percent = Math.round(ratio * 100);
        onProgressUpdateRef.current?.(percent);

        if (ratio >= AUTO_COMPLETE_THRESHOLD) {
          triggerCompletionIfNeeded();
        }
      } catch {
        // Player-ը կարող է դեռ լիովին պատրաստ չլինել state transition-ի պահին
      }
    };

    const startPolling = (player: YTPlayerInstance) => {
      clearPolling();
      pollTimerRef.current = window.setInterval(() => {
        evaluateWatchProgress(player);
      }, CHECK_INTERVAL_MS);
    };

    void loadYouTubeIframeAPI().then((YT) => {
      if (isCancelled || !containerRef.current) return;

      containerRef.current.innerHTML = '';
      const mountNode = document.createElement('div');
      mountNode.className = 'h-full w-full';
      containerRef.current.appendChild(mountNode);

      try {
        const instance = new YT.Player(mountNode, {
          videoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
          },
          events: {
            onReady: (event) => {
              if (isCancelled) return;
              evaluateWatchProgress(event.target);
            },
            onStateChange: (event) => {
              if (isCancelled) return;

              if (event.data === YT.PlayerState.PLAYING) {
                startPolling(event.target);
              } else {
                evaluateWatchProgress(event.target);
                clearPolling();
              }

              if (event.data === YT.PlayerState.ENDED) {
                triggerCompletionIfNeeded();
              }
            },
          },
        });

        playerRef.current = instance;
      } catch {
        setPlayerError(true);
      }
    });

    return () => {
      isCancelled = true;
      clearPolling();

      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore cleanup errors if iframe already detached
        }
        playerRef.current = null;
      }
    };
  }, [lessonId, videoId]);

  if (!videoId || playerError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-950 px-6 text-center text-zinc-400">
        <p className="text-sm font-medium text-zinc-300">
          {playerError
            ? 'Unable to initialize video player.'
            : 'No video available for this lesson.'}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Review the lesson notes below or switch to another lesson in the curriculum.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label={title}
      className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"
    />
  );
};