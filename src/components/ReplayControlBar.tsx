import React, { useEffect } from 'react';
import { Play, Pause, SkipForward, X } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';

export const ReplayControlBar: React.FC = () => {
  const { replay, stopReplay, stepReplayForward, togglePlayReplay, setReplaySpeed } = useChartStore();

  useEffect(() => {
    let timer: any = null;
    if (replay.active && replay.playing) {
      const intervalMs = Math.max(100, Math.floor(1000 / replay.speed));
      timer = setInterval(() => {
        if (replay.index < replay.total) {
          stepReplayForward();
        } else {
          togglePlayReplay(); // Pause when reached end
        }
      }, intervalMs);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [replay.active, replay.playing, replay.index, replay.total, replay.speed]);

  if (!replay.active) return null;

  return (
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl shadow-2xl px-4 py-2 flex items-center space-x-3 text-xs font-mono select-none">
      <div className="flex items-center space-x-1 border-r border-[var(--border-subtle)] pr-3">
        <span className="w-2 h-2 rounded-full bg-[var(--accent-gold)] animate-ping mr-1" />
        <span className="font-bold text-[var(--text-primary)]">REPLAY</span>
      </div>

      {/* Play / Pause */}
      <button
        onClick={togglePlayReplay}
        className="p-1.5 rounded-lg bg-[var(--accent-gold)] text-[#080b11] font-bold hover:brightness-110 transition-all"
        title={replay.playing ? 'Pause' : 'Play'}
      >
        {replay.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
      </button>

      {/* Step Forward */}
      <button
        onClick={stepReplayForward}
        disabled={replay.playing || replay.index >= replay.total}
        className="p-1.5 rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 transition-colors"
        title="Step 1 Bar Forward"
      >
        <SkipForward className="w-4 h-4" />
      </button>

      {/* Speed Selector */}
      <div className="flex items-center space-x-1 bg-[var(--bg-primary)] p-0.5 rounded-md border border-[var(--border-subtle)] text-[10px]">
        {[1, 2, 5, 10].map((s) => (
          <button
            key={s}
            onClick={() => setReplaySpeed(s)}
            className={`px-1.5 py-0.5 rounded transition-colors ${
              replay.speed === s
                ? 'bg-[var(--accent-gold)] text-black font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>

      {/* Bar Counter */}
      <div className="text-[11px] text-[var(--text-secondary)]">
        Bar <span className="text-[var(--text-primary)] font-bold">{replay.index}</span> / {replay.total}
      </div>

      {/* Exit */}
      <button
        onClick={stopReplay}
        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--accent-red)] transition-colors border-l border-[var(--border-subtle)] pl-2"
        title="Exit Replay"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
