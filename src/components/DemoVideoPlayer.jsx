import React, { useEffect, useState } from 'react';
import { Play, Pause, Film, Volume2 } from 'lucide-react';

/**
 * Interactive preview player used when Demo Mode is active (without a real Gemini API key).
 * Simulates playback with progress bar, camera/lighting metadata, and scene narration.
 */
export default function DemoVideoPlayer({ scene, aspectRatio }) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const total = scene.durationSec || 6;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.1 >= total) {
          setPlaying(false);
          return 0;
        }
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(timer);
  }, [playing, total]);

  const progress = Math.min(100, (elapsed / total) * 100);
  const isPortrait = aspectRatio === '9:16';

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0891B2] text-white shadow-inner ${
        isPortrait ? 'mx-auto aspect-[9/16] max-w-[240px]' : 'aspect-video w-full'
      }`}
    >
      <div
        className={`absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(167,139,250,0.35),transparent_55%),radial-gradient(circle_at_75%_75%,rgba(8,145,178,0.4),transparent_50%)] ${
          playing ? 'animate-demo-pan' : ''
        }`}
      />

      <div className="relative z-10 flex h-full flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 font-medium backdrop-blur-sm">
            <Film className="h-3.5 w-3.5" />
            Demo Preview • Cảnh {scene.id}
          </span>
          <span className="rounded-full bg-black/30 px-2 py-0.5 font-mono">
            {elapsed.toFixed(1)}s / {total}s
          </span>
        </div>

        <div className="my-auto space-y-2 text-center">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Tạm dừng xem trước' : 'Phát xem trước'}
            className="mx-auto flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/30"
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <p className="line-clamp-2 text-sm font-semibold text-white drop-shadow">
            {scene.title}
          </p>
          <p className="line-clamp-2 text-xs text-purple-100/90">
            {scene.content}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-purple-100/80">
            <span className="truncate">{scene.promptElements?.cameraAngle || 'Cinematic Shot'}</span>
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3 w-3" />
              Audio Ready
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-[#06B6D4] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
