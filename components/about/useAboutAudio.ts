"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AboutTrack } from "@/lib/about";

/**
 * Lazy HTMLAudio + Web Audio AnalyserNode hook for the About Direction E player.
 * Audio elements and AudioContext are never created until the user initiates play.
 */
export function useAboutAudio({
  tracks,
  visible,
  onTrackEnded,
}: {
  tracks: readonly AboutTrack[];
  visible: boolean;
  onTrackEnded: (endedTrackId: string) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef(false);
  const loadedTrackIdRef = useRef<string | null>(null);
  const onEndedRef = useRef(onTrackEnded);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    onEndedRef.current = onTrackEnded;
  }, [onTrackEnded]);

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.loop = false;
    audio.volume = 0.72;
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";

    audio.addEventListener("timeupdate", () => {
      setCurrentTime(audio.currentTime || 0);
    });
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    });
    audio.addEventListener("durationchange", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    });
    audio.addEventListener("play", () => {
      setIsPlaying(true);
      setAudioError(null);
    });
    audio.addEventListener("pause", () => {
      setIsPlaying(false);
    });
    audio.addEventListener("ended", () => {
      setIsPlaying(false);
      if (loadedTrackIdRef.current) {
        onEndedRef.current(loadedTrackIdRef.current);
      }
    });
    audio.addEventListener("error", () => {
      setIsPlaying(false);
      setAudioError("Unable to load audio track.");
    });

    audioRef.current = audio;
    return audio;
  }, []);

  const connectAnalyser = useCallback((audio: HTMLAudioElement) => {
    if (sourceConnectedRef.current) {
      if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.6;
      const source = ctx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceConnectedRef.current = true;
      void ctx.resume().catch(() => {});
    } catch {
      // Web Audio unavailable — bloom falls back to static glow.
    }
  }, []);

  const playTrack = useCallback(
    (track: AboutTrack, startAtSeconds?: number) => {
      if (!track.audioUrl) return;
      const audio = ensureAudio();
      connectAnalyser(audio);
      setAudioError(null);

      const isDifferent = loadedTrackIdRef.current !== track.id;
      if (isDifferent) {
        loadedTrackIdRef.current = track.id;
        setCurrentTime(startAtSeconds ?? 0);
        setDuration(0);
        audio.src = track.audioUrl;
        audio.load();
      }
      if (typeof startAtSeconds === "number" && Number.isFinite(startAtSeconds)) {
        audio.currentTime = Math.max(0, startAtSeconds);
        setCurrentTime(Math.max(0, startAtSeconds));
      }

      const doPlay = () =>
        audio.play().catch((err: unknown) => {
          setIsPlaying(false);
          const name = err instanceof DOMException ? err.name : "";
          if (name === "NotAllowedError") {
            setAudioError("Playback blocked by browser.");
          } else if (name !== "AbortError") {
            setAudioError("Unable to play audio.");
          }
        });

      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().then(doPlay).catch(doPlay);
      } else {
        void doPlay();
      }
    },
    [ensureAudio, connectAnalyser],
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    void audioCtxRef.current?.suspend().catch(() => {});
  }, []);

  const togglePlay = useCallback(
    (track: AboutTrack) => {
      const audio = audioRef.current;
      if (audio && loadedTrackIdRef.current === track.id && !audio.paused) {
        pause();
      } else {
        playTrack(track);
      }
    },
    [pause, playTrack],
  );

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(seconds)) return;
      const max =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : duration;
      const clamped = max > 0 ? Math.max(0, Math.min(max, seconds)) : Math.max(0, seconds);
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [duration],
  );

  const seekFraction = useCallback(
    (fraction: number, activeTrack: AboutTrack) => {
      const f = Math.max(0, Math.min(1, fraction));
      const audio = audioRef.current;
      if (!audio || loadedTrackIdRef.current !== activeTrack.id) {
        // Lazy-load on first scrub interaction if user drags scrubber directly.
        if (!activeTrack.audioUrl) return;
        const el = ensureAudio();
        loadedTrackIdRef.current = activeTrack.id;
        el.src = activeTrack.audioUrl;
        el.load();
        const applyOnceReady = () => {
          if (Number.isFinite(el.duration) && el.duration > 0) {
            const target = f * el.duration;
            el.currentTime = target;
            setCurrentTime(target);
            setDuration(el.duration);
          }
          el.removeEventListener("loadedmetadata", applyOnceReady);
        };
        el.addEventListener("loadedmetadata", applyOnceReady);
        return;
      }
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        const target = f * audio.duration;
        audio.currentTime = target;
        setCurrentTime(target);
      }
    },
    [ensureAudio],
  );

  // Pause when keep-alive About tab becomes hidden.
  useEffect(() => {
    if (!visible) {
      pause();
    }
  }, [visible, pause]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      audioRef.current = null;
      loadedTrackIdRef.current = null;
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      analyserRef.current = null;
      sourceConnectedRef.current = false;
      if (ctx && ctx.state !== "closed") {
        void ctx.close().catch(() => {});
      }
    };
  }, [tracks]);

  return {
    isPlaying,
    currentTime,
    duration,
    audioError,
    analyserRef,
    playTrack,
    pause,
    togglePlay,
    seek,
    seekFraction,
  };
}
