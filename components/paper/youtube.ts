/** The part of YouTube's IFrame Player API that the paper uses: developers.google.com/youtube/iframe_api_reference */
export type YouTubePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(id: string): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
};
type Options = {
  host?: string;
  width: string;
  height: string;
  videoId: string;
  playerVars: Record<string, string | number>;
  events: { onReady?: () => void; onStateChange?: (e: { data: number }) => void; onError?: () => void };
};
type YouTubeApi = { Player: new (el: HTMLElement, options: Options) => YouTubePlayer };

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const STATE = { ended: 0, playing: 1, paused: 2, buffering: 3 };

let loading: Promise<YouTubeApi> | null = null;

/** Fetched from YouTube only when the first film is pressed. */
export function loadYouTube() {
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT as YouTubeApi);
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      before?.();
      resolve(window.YT as YouTubeApi);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("YouTube could not be reached"));
    };
    document.head.append(script);
  });
  return loading;
}
