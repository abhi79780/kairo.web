import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  MonitorUp,
  Play,
  Pause,
  RotateCcw,
  Mic,
  Video,
} from 'lucide-react';
import { Windows11Desktop } from './Windows11Desktop';
import { KairoFloatingWindow, type ChatMessage } from './KairoFloatingWindow';
import { RealisticCursor } from './KairoBrand';

const TOTAL_DURATION_MS = 14000;
const USER_QUESTION = 'Can you explain this code?';
const KAIRO_ANSWER =
  "This function validates the input, processes the data and returns the result. Here's how each step works...";

export const Demo2PrivacyShield: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.3 });
  const prefersReducedMotion = useReducedMotion();

  const [elapsedMs, setElapsedMs] = useState<number>(prefersReducedMotion ? 11500 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(!prefersReducedMotion);
  const [hasUserPaused, setHasUserPaused] = useState<boolean>(false);

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (isInView && !hasUserPaused) {
      setIsPlaying(true);
    } else if (!isInView) {
      setIsPlaying(false);
    }
  }, [isInView, hasUserPaused, prefersReducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      setElapsedMs((prev) => {
        const next = prev + delta;
        return next >= TOTAL_DURATION_MS ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const sec = elapsedMs / 1000;

  // Timeline (0-14s):
  // 0-2.5s: 1-to-1 video meeting active, Person A enables screen sharing of VS Code
  // 2.5-4.5s: Left panel opens Kairo on Person A's screen; Right panel shows only shared VS Code
  // 4.5-7.2s: Person A types "Can you explain this code?" & sends; synchronized cursor activity
  // 7.2-11.2s: Kairo responds on left panel; Right panel shows only clean VS Code
  // 11.2-14s: Hold comparison with "Visible to you. Hidden from your audience."
  const isEnablingShare = sec >= 1.2 && sec < 2.2;
  const isSharingActive = sec >= 2.2;
  const isKairoOpen = sec >= 2.6;
  const isTypingPrompt = sec >= 4.4 && sec < 6.4;
  const promptChars =
    sec < 4.4
      ? 0
      : sec >= 6.4
        ? USER_QUESTION.length
        : Math.floor(((sec - 4.4) / 2.0) * USER_QUESTION.length);

  const promptSent = sec >= 6.6;
  const isAnalyzing = sec >= 6.7 && sec < 8.0;
  const highlightCode = sec >= 6.8 && sec < 11.5;
  const answerStarted = sec >= 8.0;
  const answerChars =
    sec < 8.0
      ? 0
      : sec >= 11.2
        ? KAIRO_ANSWER.length
        : Math.floor(((sec - 8.0) / 3.2) * KAIRO_ANSWER.length);

  // Synchronized cursor on the VS Code / screen area (%)
  let syncCursor = { x: 42, y: 44, visible: true };
  if (sec < 2.5) {
    const t = sec / 2.5;
    syncCursor = {
      x: 34 + 14 * Math.sin(t * Math.PI),
      y: 42 + 8 * Math.cos(t * Math.PI),
      visible: true,
    };
  } else if (sec < 4.4) {
    const t = (sec - 2.5) / 1.9;
    syncCursor = {
      x: 34 + 16 * t,
      y: 48 - 10 * t,
      visible: true,
    };
  } else if (sec < 8.0) {
    syncCursor = { x: 46, y: 39, visible: true };
  } else {
    const t = Math.min(1, (sec - 8.0) / 3.0);
    syncCursor = {
      x: 46 - 8 * t,
      y: 39 + 12 * t,
      visible: true,
    };
  }

  const leftMessages: ChatMessage[] = [];
  if (promptSent) {
    leftMessages.push({ id: 'd2-u1', sender: 'user', text: USER_QUESTION });
  }
  if (isAnalyzing && !answerStarted) {
    leftMessages.push({ id: 'd2-think', sender: 'kairo', text: 'Reading code...' });
  } else if (answerStarted) {
    leftMessages.push({
      id: 'd2-k1',
      sender: 'kairo',
      text: KAIRO_ANSWER.slice(0, answerChars),
    });
  }

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      setHasUserPaused(true);
    } else {
      setIsPlaying(true);
      setHasUserPaused(false);
    }
  };

  const handleReplay = () => {
    setElapsedMs(0);
    setHasUserPaused(false);
    setIsPlaying(true);
  };

  return (
    <section
      id="privacy"
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12"
    >
      <div className="relative overflow-hidden rounded-3xl bg-[#070C18] text-white shadow-[0_24px_80px_rgba(7,12,24,0.35)] border border-slate-800/80 p-6 sm:p-10 lg:p-12">
        {/* Ambient glow */}
        <div
          className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 h-80 w-[34rem] rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #1E6BFF 0%, transparent 70%)' }}
        />

        {/* Header */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#1E6BFF]/15 border border-[#1E6BFF]/30 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-[#60A5FA] mb-3.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8]" />
              1-to-1 Meeting Privacy Demo
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Share your screen. Not your assistant.
            </h2>
            <p className="mt-3 text-slate-300 text-base sm:text-lg leading-relaxed">
              Kairo stays visible on your computer while remaining hidden from the people watching your shared screen.
            </p>
          </div>

          {/* Screen-Sharing Status + Playback Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-300 ${
                isSharingActive
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : isEnablingShare
                    ? 'bg-[#1E6BFF]/20 border-[#38BDF8]/50 text-[#38BDF8]'
                    : 'bg-white/5 border-white/15 text-slate-300'
              }`}
            >
              <MonitorUp className="h-4 w-4" />
              <span>
                {isSharingActive
                  ? 'Screen Sharing: ON'
                  : isEnablingShare
                    ? 'Sharing VS Code...'
                    : '1-to-1 Call Active'}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePlayPause}
              aria-label={isPlaying ? 'Pause comparison' : 'Play comparison'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay comparison"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          </div>
        </div>

        {/* Synchronized Two-Panel Comparison */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* LEFT PANEL — YOUR SCREEN */}
          <div className="flex flex-col rounded-2xl bg-white/[0.04] border border-white/12 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#1E6BFF]/20 text-[#60A5FA]">
                  <Eye className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">Your Screen</span>
              </div>
              <span className="shrink-0 rounded-full bg-[#1E6BFF]/20 border border-[#1E6BFF]/35 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#60A5FA] whitespace-nowrap">
                Kairo visible to you
              </span>
            </div>

            <div className="relative min-h-[270px] sm:min-h-0 sm:aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-700/80 shadow-lg">
              <Windows11Desktop
                className="h-full w-full"
                showVSCode={true}
                highlightCodeSection={highlightCode}
                kairoOpenInTaskbar={isKairoOpen}
                subtleWindowScan={isAnalyzing}
                compact
              >
                {/* Floating 1-to-1 Video Call PIP (Person B + Person A) */}
                <div className="absolute left-1.5 sm:left-2 bottom-1.5 sm:bottom-2 z-20 w-[104px] sm:w-[150px] rounded-lg bg-[#0F172A]/95 border border-slate-700/90 shadow-xl overflow-hidden backdrop-blur-xs">
                  <div className="flex items-center justify-between px-2 py-1 border-b border-slate-800 text-[8px] font-medium text-slate-300">
                    <span className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      1-to-1 Meeting
                    </span>
                    <div className="flex items-center gap-1 text-slate-400">
                      <Mic className="h-2.5 w-2.5" />
                      <Video className="h-2.5 w-2.5" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1">
                    <div className="relative aspect-[4/3] overflow-hidden rounded bg-slate-800">
                      <img
                        src="/person-b.jpg"
                        alt="Person B in meeting"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-0.5 left-0.5 rounded bg-black/65 px-1 text-[7px] text-white">
                        Maya
                      </span>
                    </div>
                    <div className="relative aspect-[4/3] overflow-hidden rounded bg-slate-800">
                      <img
                        src="/person-a.jpg"
                        alt="You presenting"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-0.5 left-0.5 rounded bg-black/65 px-1 text-[7px] text-white">
                        You
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kairo Floating Assistant Window (ONLY on Your Screen) */}
                <AnimatePresence>
                  {isKairoOpen && (
                    <div className="absolute right-1.5 sm:right-2.5 top-2 bottom-2 sm:top-2.5 sm:bottom-2.5 w-[59%] sm:w-[52%] z-20 flex items-center">
                      <KairoFloatingWindow
                        className="w-full h-full max-h-full"
                        welcomeText={
                          leftMessages.length === 0
                            ? 'Hey! How can I help you today?'
                            : undefined
                        }
                        messages={leftMessages}
                        inputValue={
                          !promptSent ? USER_QUESTION.slice(0, promptChars) : ''
                        }
                        showCaret={isTypingPrompt}
                        isThinking={isAnalyzing && !answerStarted}
                        mascotSize={38}
                        compact
                      />
                    </div>
                  )}
                </AnimatePresence>

                {/* Synchronized Cursor */}
                {syncCursor.visible && !prefersReducedMotion && (
                  <div
                    className="absolute z-30"
                    style={{ left: `${syncCursor.x}%`, top: `${syncCursor.y}%` }}
                  >
                    <RealisticCursor />
                  </div>
                )}
              </Windows11Desktop>
            </div>
          </div>

          {/* Animated Privacy Shield Divider (Desktop center) */}
          <div className="hidden lg:flex pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex-col items-center">
            <motion.div
              animate={
                isSharingActive && !prefersReducedMotion
                  ? { scale: [1, 1.07, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#070C18] border-2 border-[#1E6BFF] shadow-[0_0_26px_rgba(30,107,255,0.65)]"
            >
              <ShieldCheck className="h-5 w-5 text-[#38BDF8]" />
            </motion.div>
          </div>

          {/* RIGHT PANEL — WHAT OTHERS SEE */}
          <div className="flex flex-col rounded-2xl bg-white/[0.04] border border-white/12 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                  <EyeOff className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">What Others See</span>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-300 whitespace-nowrap">
                Clean shared feed
              </span>
            </div>

            {/* Person B's Meeting View Container */}
            <div className="relative min-h-[270px] sm:min-h-0 sm:aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-700/80 bg-[#0B1221] shadow-lg flex flex-col">
              {/* Generic Video-Conferencing Top Bar */}
              <div className="flex items-center justify-between bg-[#0F172A] px-2.5 py-1 border-b border-slate-800 text-[9px] text-slate-300">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-medium">Viewing Alex&apos;s screen</span>
                </div>
                <span className="text-slate-400">1080p HD</span>
              </div>

              {/* Meeting Stage: Shared Screen + Participant Tiles */}
              <div className="relative flex-1 flex overflow-hidden">
                {/* Shared Screen Feed (NO Kairo mascot, NO Kairo window, NO chat, NO Kairo taskbar icon) */}
                <div className="relative flex-1 h-full overflow-hidden">
                  <Windows11Desktop
                    className="h-full w-full"
                    showVSCode={true}
                    highlightCodeSection={highlightCode}
                    kairoOpenInTaskbar={false}
                    compact
                  >
                    {/* Same Synchronized Cursor Activity */}
                    {syncCursor.visible && !prefersReducedMotion && (
                      <div
                        className="absolute z-30"
                        style={{ left: `${syncCursor.x}%`, top: `${syncCursor.y}%` }}
                      >
                        <RealisticCursor />
                      </div>
                    )}
                  </Windows11Desktop>
                </div>

                {/* Right Participant Strip in Person B's Meeting Window */}
                <div className="w-[62px] sm:w-[86px] shrink-0 bg-[#0B1221] border-l border-slate-800 p-1 sm:p-1.5 flex flex-col gap-1.5 justify-center">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-[#1E6BFF]/50 bg-slate-800">
                    <img
                      src="/person-a.jpg"
                      alt="Alex presenting"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[7px] text-white">
                      Alex
                    </span>
                  </div>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-slate-700 bg-slate-800">
                    <img
                      src="/person-b.jpg"
                      alt="Maya watching"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[7px] text-white">
                      Maya
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Highlight Banner */}
        <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl bg-[#1E6BFF]/12 border border-[#1E6BFF]/30 px-5 py-4 text-left">
          <div className="flex items-start sm:items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <div className="text-sm sm:text-base font-bold text-white">
                Visible to you. Hidden from your audience.
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Kairo automatically hides its assistant interface during screen sharing, keeping your AI conversations private.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
