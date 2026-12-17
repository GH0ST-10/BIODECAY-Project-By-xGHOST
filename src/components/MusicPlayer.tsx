import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Shuffle,
  Repeat,
  Repeat1,
  ChevronUp,
  ChevronDown,
  Radio
} from 'lucide-react';
import { SOUNDTRACK } from '../config/musicConfig';

const VOLUME_STORAGE_KEY = 'biodecay-radio-volume';

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

interface MusicPlayerProps {
  siteLoaded?: boolean;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ siteLoaded = true }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const shouldPlayOnTrackChangeRef = useRef(true);
  const isFirstRenderRef = useRef(true);
  const audioBlessedRef = useRef(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isLoopOne, setIsLoopOne] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(VOLUME_STORAGE_KEY);
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return 0.45;
  });

  const currentTrack = SOUNDTRACK[currentIndex];

  // Sync audio element volume & mute state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.muted = isMuted;
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage access errors
    }
  }, [volume, isMuted]);

  // If user interacts during the initial zombie loading screen, silently bless the <audio> element
  // so unmuted playback succeeds automatically the instant the loader finishes.
  useEffect(() => {
    if (siteLoaded || audioBlessedRef.current) return;
    const audio = audioRef.current;
    if (!audio) return;

    const blessAudio = () => {
      if (audioBlessedRef.current || userPausedRef.current) return;
      audioBlessedRef.current = true;
      const prevMuted = audio.muted;
      audio.muted = true;
      const p = audio.play();
      if (p !== undefined) {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = prevMuted;
        }).catch(() => {
          audio.muted = prevMuted;
          audioBlessedRef.current = false;
        });
      }
      cleanup();
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'click'];
    const cleanup = () => {
      events.forEach((evt) => window.removeEventListener(evt, blessAudio, true));
    };

    events.forEach((evt) => window.addEventListener(evt, blessAudio, { capture: true, passive: true }));
    return cleanup;
  }, [siteLoaded]);

  // Autoplay immediately once site finishes loading; if browser blocks unmuted autoplay,
  // unlock automatically on the first user gesture anywhere on the page.
  useEffect(() => {
    if (!siteLoaded) return;
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'click'];

    const removeUnlockListeners = () => {
      events.forEach((evt) => window.removeEventListener(evt, handleUserGesture, true));
      audio.removeEventListener('canplay', handleCanPlay);
    };

    const tryAutoplay = () => {
      if (cancelled || userPausedRef.current || !audio.paused) return;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (cancelled) return;
            setIsPlaying(true);
            setNeedsInteraction(false);
            removeUnlockListeners();
          })
          .catch(() => {
            if (cancelled) return;
            setIsPlaying(false);
            setNeedsInteraction(true);
          });
      }
    };

    const handleCanPlay = () => {
      if (!userPausedRef.current && audio.paused) {
        tryAutoplay();
      }
    };

    const handleUserGesture = (e: Event) => {
      if (userPausedRef.current) {
        removeUnlockListeners();
        return;
      }
      // Let direct clicks on the radio player buttons handle themselves without double-toggling
      if (e.target instanceof Element && e.target.closest('.radio-deck-controls-guard')) {
        return;
      }
      tryAutoplay();
    };

    events.forEach((evt) => window.addEventListener(evt, handleUserGesture, { capture: true, passive: true }));
    audio.addEventListener('canplay', handleCanPlay);

    // Attempt autoplay right after the site finishes loading
    tryAutoplay();

    return () => {
      cancelled = true;
      removeUnlockListeners();
    };
  }, [siteLoaded]);

  // Load and play when track changes (skip redundant reload on initial mount)
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    setCurrentTime(0);
    setDuration(0);
    audio.load();

    if (siteLoaded && shouldPlayOnTrackChangeRef.current && !userPausedRef.current) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setNeedsInteraction(false);
          })
          .catch(() => {
            setIsPlaying(false);
            setNeedsInteraction(true);
          });
      }
    }
  }, [currentIndex, siteLoaded]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      userPausedRef.current = true;
      shouldPlayOnTrackChangeRef.current = false;
      audio.pause();
      setIsPlaying(false);
      setNeedsInteraction(false);
    } else {
      userPausedRef.current = false;
      shouldPlayOnTrackChangeRef.current = true;
      audio.muted = isMuted;
      audio.volume = isMuted ? 0 : volume;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [isMuted, volume]);

  const selectTrack = useCallback((index: number) => {
    userPausedRef.current = false;
    shouldPlayOnTrackChangeRef.current = true;
    if (index === currentIndex) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
        }).catch(() => {});
      }
    } else {
      setCurrentIndex(index);
    }
  }, [currentIndex]);

  const handleNext = useCallback(() => {
    userPausedRef.current = false;
    shouldPlayOnTrackChangeRef.current = true;
    setCurrentIndex((prev) => {
      if (isShuffled && SOUNDTRACK.length > 1) {
        let next = prev;
        while (next === prev) {
          next = Math.floor(Math.random() * SOUNDTRACK.length);
        }
        return next;
      }
      return (prev + 1) % SOUNDTRACK.length;
    });
  }, [isShuffled]);

  const handlePrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    userPausedRef.current = false;
    shouldPlayOnTrackChangeRef.current = true;
    setCurrentIndex((prev) => (prev - 1 + SOUNDTRACK.length) % SOUNDTRACK.length);
  }, []);

  const handleEnded = useCallback(() => {
    const audio = audioRef.current;
    if (isLoopOne && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    handleNext();
  }, [isLoopOne, handleNext]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = parseFloat(e.target.value);
    const audio = audioRef.current;
    if (audio && Number.isFinite(nextTime)) {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = parseFloat(e.target.value);
    if (Number.isFinite(nextVol)) {
      setVolume(nextVol);
      if (nextVol > 0 && isMuted) {
        setIsMuted(false);
      }
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <aside
      className={`radio-deck ${isExpanded ? 'expanded' : 'collapsed'} ${isPlaying ? 'playing' : ''} ${siteLoaded ? 'ready' : 'waiting'}`}
      aria-label="BIODECAY Soundtrack Radio"
    >
      <audio
        ref={audioRef}
        src={currentTrack.src}
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onPlay={() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
      />

      {/* Autoplay prompt badge shown only if browser blocks unmuted autoplay after load */}
      {siteLoaded && needsInteraction && !isPlaying && !isExpanded && (
        <button
          type="button"
          className="radio-unlock-banner radio-deck-controls-guard"
          onClick={togglePlay}
        >
          <Volume2 size={13} aria-hidden="true" />
          <span>Click anywhere to enable soundtrack</span>
        </button>
      )}

      {/* Expanded Panel */}
      {isExpanded && (
        <div className="radio-body radio-deck-controls-guard">
          <div className="radio-header">
            <span className="radio-tag">
              <i className={`radio-led ${isPlaying ? 'on' : ''}`} aria-hidden="true" />
              BIODECAY RADIO
            </span>
            <span className="radio-counter">
              {String(currentIndex + 1).padStart(2, '0')} / {String(SOUNDTRACK.length).padStart(2, '0')}
            </span>
          </div>

          <div className="radio-now-playing">
            <div className="radio-track-title" title={currentTrack.title}>
              {currentTrack.title}
            </div>
            <div className="radio-track-sub">
              {needsInteraction && !isPlaying
                ? 'Click anywhere or press play to tune in'
                : currentTrack.artist}
            </div>
          </div>

          {/* Seek Progress Bar */}
          <div className="radio-progress-wrap">
            <span className="radio-time">{formatTime(currentTime)}</span>
            <input
              type="range"
              className="radio-slider radio-seek"
              min={0}
              max={duration || 100}
              step={0.1}
              value={duration ? currentTime : 0}
              onChange={handleSeek}
              aria-label="Seek track position"
              style={{ '--pct': `${progressPercent}%` } as React.CSSProperties}
            />
            <span className="radio-time">{formatTime(duration)}</span>
          </div>

          {/* Transport Controls */}
          <div className="radio-controls">
            <button
              type="button"
              className={`radio-icon-btn ${isShuffled ? 'active' : ''}`}
              onClick={() => setIsShuffled((s) => !s)}
              aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
              title="Shuffle"
            >
              <Shuffle size={14} />
            </button>

            <button
              type="button"
              className="radio-icon-btn"
              onClick={handlePrev}
              aria-label="Previous track"
              title="Previous"
            >
              <SkipBack size={16} />
            </button>

            <button
              type="button"
              className="radio-play-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>

            <button
              type="button"
              className="radio-icon-btn"
              onClick={handleNext}
              aria-label="Next track"
              title="Next"
            >
              <SkipForward size={16} />
            </button>

            <button
              type="button"
              className={`radio-icon-btn ${isLoopOne ? 'active' : ''}`}
              onClick={() => setIsLoopOne((l) => !l)}
              aria-label={isLoopOne ? 'Disable single track loop' : 'Loop current track'}
              title={isLoopOne ? 'Looping current track' : 'Loop track'}
            >
              {isLoopOne ? <Repeat1 size={14} /> : <Repeat size={14} />}
            </button>
          </div>

          {/* Volume Bar */}
          <div className="radio-volume-wrap">
            <button
              type="button"
              className="radio-icon-btn"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <input
              type="range"
              className="radio-slider radio-volume"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Volume"
              style={{ '--pct': `${(isMuted ? 0 : volume) * 100}%` } as React.CSSProperties}
            />
          </div>

          {/* Playlist */}
          <ul className="radio-playlist" aria-label="Soundtrack playlist">
            {SOUNDTRACK.map((track, index) => {
              const active = index === currentIndex;
              return (
                <li key={track.id}>
                  <button
                    type="button"
                    className={`radio-track-item ${active ? 'active' : ''}`}
                    onClick={() => selectTrack(index)}
                  >
                    <span className="radio-track-num">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="radio-track-name">{track.title}</span>
                    {active && isPlaying && (
                      <span className="radio-eq small" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Always-visible Compact Dock Bar */}
      <div className="radio-dock radio-deck-controls-guard">
        <button
          type="button"
          className="radio-play-mini"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause soundtrack' : 'Play soundtrack'}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <button
          type="button"
          className="radio-dock-info"
          onClick={() => setIsExpanded((e) => !e)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse radio player' : 'Expand radio player'}
        >
          <span className="radio-dock-top">
            {isPlaying ? (
              <span className="radio-eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <Radio size={12} className="radio-dock-ico" aria-hidden="true" />
            )}
            <span className="radio-dock-label">
              {needsInteraction && !isPlaying ? 'TAP TO START OST' : 'BIODECAY OST'}
            </span>
          </span>
          <span className="radio-dock-title">{currentTrack.title}</span>
        </button>

        <div className="radio-dock-actions">
          <button
            type="button"
            className="radio-mini-btn"
            onClick={handleNext}
            aria-label="Next track"
            title="Next track"
          >
            <SkipForward size={13} />
          </button>
          <button
            type="button"
            className="radio-mini-btn"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
          <button
            type="button"
            className="radio-mini-btn"
            onClick={() => setIsExpanded((e) => !e)}
            aria-label={isExpanded ? 'Collapse playlist' : 'Expand playlist'}
            title={isExpanded ? 'Collapse' : 'Playlist'}
          >
            {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>
    </aside>
  );
};
