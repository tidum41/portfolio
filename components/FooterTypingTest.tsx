"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  computeTypingStats,
  rankVisitorRun,
  readLocalBest,
  saveLocalBest,
  SEEDED_TYPING_BOARD,
  TYPING_PASSAGE,
  type BoardEntry,
  type LocalBestRun,
} from "@/lib/typingBoard";
import styles from "./FooterTypingTest.module.css";

const DESKTOP_FINE_MEDIA = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const PREVIEW_ROWS = SEEDED_TYPING_BOARD.slice(0, 4);

type Mode = "idle" | "typing" | "result";

interface RunResult {
  wpm: number;
  accuracy: number;
  rank: number;
  rows: Array<BoardEntry & { rank: number }>;
}

export default function FooterTypingTest() {
  const [eligible, setEligible] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [localBest, setLocalBest] = useState<LocalBestRun | null>(null);

  const typedRef = useRef<string>("");
  const startedAtRef = useRef<number>(0);
  const totalKeystrokesRef = useRef<number>(0);
  const errorKeystrokesRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia(DESKTOP_FINE_MEDIA);
    const sync = () => {
      const ok = mq.matches;
      setEligible(ok);
      if (ok) {
        setLocalBest(readLocalBest());
      } else {
        setMode("idle");
        typedRef.current = "";
        setTyped("");
        setResult(null);
        startedAtRef.current = 0;
        totalKeystrokesRef.current = 0;
        errorKeystrokesRef.current = 0;
      }
    };
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  useEffect(() => {
    if (!eligible) return;
    if (mode === "typing") {
      inputRef.current?.focus({ preventScroll: true });
    } else if (mode === "result") {
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [eligible, mode]);

  const resetRunMetrics = useCallback(() => {
    startedAtRef.current = 0;
    totalKeystrokesRef.current = 0;
    errorKeystrokesRef.current = 0;
  }, []);

  const exitToIdle = useCallback(() => {
    typedRef.current = "";
    setTyped("");
    setResult(null);
    resetRunMetrics();
    setMode("idle");
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [resetRunMetrics]);

  const processChar = useCallback(
    (char: string) => {
      const prevTyped = typedRef.current;
      if (prevTyped.length >= TYPING_PASSAGE.length) return;
      if (!startedAtRef.current) {
        startedAtRef.current = Date.now();
      }
      totalKeystrokesRef.current += 1;
      const expected = TYPING_PASSAGE[prevTyped.length];
      if (char !== expected) {
        errorKeystrokesRef.current += 1;
      }
      const nextTyped = prevTyped + char;
      if (nextTyped === TYPING_PASSAGE) {
        const elapsedMs = Date.now() - startedAtRef.current;
        const { wpm, accuracy } = computeTypingStats(
          elapsedMs,
          TYPING_PASSAGE.length,
          totalKeystrokesRef.current,
          errorKeystrokesRef.current,
        );
        const ranked = rankVisitorRun(wpm, accuracy);
        const saved = saveLocalBest(wpm, accuracy);
        setLocalBest(saved);
        setResult({
          wpm,
          accuracy,
          rank: ranked.rank,
          rows: ranked.rows,
        });
        typedRef.current = "";
        setTyped("");
        resetRunMetrics();
        setMode("result");
        return;
      }
      typedRef.current = nextTyped;
      setTyped(nextTyped);
    },
    [resetRunMetrics],
  );

  const startTyping = useCallback(
    (initialChar?: string) => {
      setResult(null);
      resetRunMetrics();
      typedRef.current = "";
      setTyped("");
      setMode("typing");
      if (initialChar && initialChar.length === 1) {
        processChar(initialChar);
      }
      requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    },
    [processChar, resetRunMetrics],
  );

  const handleIdleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        startTyping();
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        startTyping(e.key);
      }
    },
    [startTyping],
  );

  const handleInputKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        exitToIdle();
        return;
      }
      if (e.key === "Tab") {
        e.preventDefault();
        startTyping();
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        const next = typedRef.current.slice(0, -1);
        typedRef.current = next;
        setTyped(next);
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        processChar(e.key);
      }
    },
    [exitToIdle, processChar, startTyping],
  );

  const handleResultKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        exitToIdle();
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        startTyping();
      }
    },
    [exitToIdle, startTyping],
  );

  if (!eligible) return null;

  let firstError = -1;
  for (let i = 0; i < typed.length; i += 1) {
    if (typed[i] !== TYPING_PASSAGE[i]) {
      firstError = i;
      break;
    }
  }
  const correctEnd = firstError === -1 ? typed.length : firstError;
  const correctSlice = correctEnd > 0 ? TYPING_PASSAGE.slice(0, correctEnd) : "";
  const errorSlice = firstError !== -1 ? typed.slice(firstError) : "";
  const restSlice =
    typed.length < TYPING_PASSAGE.length ? TYPING_PASSAGE.slice(typed.length) : "";

  return (
    <section
      aria-label="Footer typing test"
      className={styles.root}
      data-footer-typing-egg
      data-typing-state={mode}
    >
      {mode === "idle" && (
        <div
          key="idle"
          className={`${styles.stage} ${styles.idleWrap}`}
          onClick={() => startTyping()}
          onKeyDown={handleIdleKeyDown}
        >
          <div className={styles.idleCopy}>
            <p className={styles.idleHeading}>Think you&apos;re faster?</p>
            <button
              type="button"
              className={styles.cta}
              data-typing-cta
              onClick={(e) => {
                e.stopPropagation();
                startTyping();
              }}
            >
              Take your spot
            </button>
            {localBest && (
              <p className={styles.bestNote}>
                Your best: {localBest.wpm} wpm ({localBest.accuracy}%)
              </p>
            )}
          </div>

          <ol className={styles.board} aria-label="Leaderboard preview">
            {PREVIEW_ROWS.map((entry, idx) => (
              <li
                key={entry.id}
                className={styles.boardRow}
                data-typing-board-row
                data-typing-rank-num={idx + 1}
              >
                <span className={styles.rankCol}>#{idx + 1}</span>
                <span className={styles.wpmCol}>{entry.wpm} wpm</span>
                <span className={styles.handleCol}>{entry.handle}</span>
              </li>
            ))}
            <li className={`${styles.boardRow} ${styles.openSlotRow}`} aria-hidden="true">
              <span className={styles.rankCol}>--</span>
              <span className={styles.wpmCol}>
                &#8203;
                <span className={styles.caretAnchor}>
                  <span className={`${styles.caret} ${styles.caretBlinking}`} />
                </span>
              </span>
              <span className={styles.handleCol}>you</span>
            </li>
          </ol>
        </div>
      )}

      {mode === "typing" && (
        <div
          key="typing"
          className={`${styles.stage} ${styles.typingWrap}`}
          onClick={() => inputRef.current?.focus({ preventScroll: true })}
        >
          <input
            ref={inputRef}
            type="text"
            value=""
            onChange={() => {}}
            onKeyDown={handleInputKeyDown}
            className={styles.hiddenInput}
            data-typing-input
            aria-label="Type the passage shown"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <p className={styles.passage} data-typing-passage aria-live="off">
            {correctSlice && (
              <span className={styles.typedCorrect} data-typing-correct>
                {correctSlice}
              </span>
            )}
            {errorSlice && (
              <span className={styles.typedError} data-typing-error>
                {errorSlice}
              </span>
            )}
            <span className={styles.caretAnchor} aria-hidden="true">
              <span
                className={`${styles.caret} ${typed.length === 0 ? styles.caretBlinking : ""}`}
                data-typing-caret
              />
            </span>
            {restSlice && <span className={styles.untyped}>{restSlice}</span>}
          </p>
          <p className={styles.helper}>
            {firstError !== -1 ? "Backspace to fix. Esc to close." : "Esc to close."}
          </p>
        </div>
      )}

      {mode === "result" && result && (
        <div
          key="result"
          ref={resultRef}
          tabIndex={-1}
          role="region"
          aria-label="Typing test result"
          className={`${styles.stage} ${styles.resultWrap}`}
          onKeyDown={handleResultKeyDown}
        >
          <div className={styles.resultSummary}>
            <p className={styles.statLine}>
              <span data-typing-wpm>{result.wpm}</span>
              <span className={styles.statUnit}> wpm</span>
            </p>
            <p className={styles.metaLine}>
              <span data-typing-accuracy>{result.accuracy}%</span> accuracy ·{" "}
              <span data-typing-rank>#{result.rank} on the board</span>
            </p>
            <div className={styles.resultActions}>
              <button
                type="button"
                className={styles.restartBtn}
                data-typing-restart
                onClick={() => startTyping()}
              >
                Try again
              </button>
              <span className={styles.restartHint}>Tab or Enter · Esc to close</span>
            </div>
          </div>

          <ol className={styles.board} aria-label="Leaderboard results">
            {result.rows.map((entry) => (
              <li
                key={entry.id}
                className={`${styles.boardRow} ${entry.isVisitor ? styles.visitorRow : ""}`}
                data-typing-board-row
                data-typing-rank-num={entry.rank}
                data-typing-visitor={entry.isVisitor ? "true" : "false"}
              >
                <span className={styles.rankCol}>#{entry.rank}</span>
                <span className={styles.wpmCol}>{entry.wpm} wpm</span>
                <span className={styles.handleCol}>
                  {entry.handle}
                  {entry.isVisitor && (
                    <span className={styles.visitorDot} aria-hidden="true" />
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
