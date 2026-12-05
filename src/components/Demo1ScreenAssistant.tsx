import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Windows11Desktop } from './Windows11Desktop';
import { KairoFloatingWindow, type ChatMessage } from './KairoFloatingWindow';
import { RealisticCursor } from './KairoBrand';

const TOTAL_DURATION_MS = 13000;
const WELCOME_MSG =
  'Hello! I am Kairo, a fast and helpful Windows AI assistant. How can I help you today?';
const USER_PROMPT = 'Which app is open on my screen?';
const KAIRO_RESPONSE = "You're viewing File Explorer.";

export const Demo1ScreenAssistant: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();

  const [elapsedMs, setElapsedMs] = useState<number>(prefersReducedMotion ? 11500 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(!prefersReducedMotion);
  const [hasUserPaused, setHasUserPaused] = useState<boolean>(false);

  // Auto-play when scrolled into view, pause when off-screen
  useEffect(() => {
    if (prefersReducedMotion) return;
    if (isInView && !hasUserPaused) {
      setIsPlaying(true);
    } else if (!isInView) {
      setIsPlaying(false);
    }
  }, [isInView, hasUserPaused, prefersReducedMotion]);

  // Smooth timeline ticker
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= TOTAL_DURATION_MS) {
          return 0; // loop smoothly
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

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

  const sec = elapsedMs / 1000;

  // Derived timeline states (0-13s)
  const kairoIconClicked = sec >= 2.0 && sec < 2.5;
  const kairoSelected = sec >= 1.9 && sec < 3.0;
  const isWindowOpen = sec >= 2.25;
  const isTypingPrompt = sec >= 4.2 && sec < 5.75;
  const promptCharCount =
    sec < 4.2
      ? 0
      : sec >= 5.75
        ? USER_PROMPT.length
        : Math.floor(((sec - 4.2) / 1.55) * USER_PROMPT.length);

  const sendClicked = sec >= 5.75 && sec < 6.15;
  const promptSent = sec >= 5.95;
  const isScanning = sec >= 6.05 && sec < 8.0;
  const isThinking = sec >= 6.05 && sec < 8.1;
  const responseStarted = sec >= 8.1;
  const responseCharCount =
    sec < 8.1
      ? 0
      : sec >= 10.6
        ? KAIRO_RESPONSE.length
        : Math.floor(((sec - 8.1) / 2.5) * KAIRO_RESPONSE.length);

  // Cursor position (%) inside desktop
  let cursorPos = { x: 84, y: 78, visible: true };
  if (sec < 0.3) {
    cursorPos = { x: 85, y: 84, visible: true };
  } else if (sec < 2.0) {
    // Move towards Kairo desktop icon on left
    const t = Math.min(1, (sec - 0.3) / 1.4);
    const ease = 1 - Math.pow(1 - t, 3);
    cursorPos = {
      x: 85 + (6.8 - 85) * ease,
      y: 84 + (48 - 84) * ease,
      visible: true,
    };
  } else if (sec < 3.8) {
    // Hold near Kairo icon after click
    cursorPos = { x: 6.8, y: 48, visible: true };
  } else if (sec < 4.3) {
    // Move into chat input
    const t = Math.min(1, (sec - 3.8) / 0.5);
    const ease = 1 - Math.pow(1 - t, 3);
    cursorPos = {
      x: 6.8 + (72 - 6.8) * ease,
      y: 48 + (76 - 48) * ease,
      visible: true,
    };
  } else if (sec < 5.5) {
    // Rest near input while typing
    cursorPos = { x: 72, y: 76, visible: true };
  } else if (sec < 6.2) {
    // Move to send button
    const t = Math.min(1, (sec - 5.5) / 0.25);
    cursorPos = {
      x: 72 + (88.5 - 72) * t,
      y: 76 + (76 - 76) * t,
      visible: true,
    };
  } else {
    cursorPos = { x: 88.5, y: 76, visible: sec < 7.2 };
  }

  // Build chat messages
  const messages: ChatMessage[] = [];
  if (promptSent) {
    messages.push({ id: 'u1', sender: 'user', text: USER_PROMPT });
  }
  if (isThinking && !responseStarted) {
    messages.push({ id: 'k1-think', sender: 'kairo', text: 'Analyzing screen...' });
  } else if (responseStarted) {
    messages.push({
      id: 'k1',
      sender: 'kairo',
      text: KAIRO_RESPONSE.slice(0, responseCharCount),
    });
  }

  const progressPct = (elapsedMs / TOTAL_DURATION_MS) * 100;
  const formattedTime = `0:${Math.floor(sec).toString().padStart(2, '0')}`;

  return (
    <section
      id="demo"
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12"
    >
      <div className="relative overflow-hidden rounded-3xl bg-[#070C18] text-white shadow-[0_24px_80px_rgba(7,12,24,0.35)] border border-slate-800/80 p-6 sm:p-10 lg:p-12">
        {/* Subtle electric blue ambient glow */}
        <div
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #1E6BFF 0%, transparent 70%)' }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Copy & Controls */}
          <div className="lg:col-span-5 flex flex-col items-start text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#1E6BFF]/15 border border-[#1E6BFF]/30 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-[#60A5FA] mb-4">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8] animate-pulse" />
              Interactive Demo
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12]">
              Meet your new screen assistant.
            </h2>

            <p className="mt-3.5 text-slate-300 text-base sm:text-lg leading-relaxed">
              See how Kairo understands what you&apos;re working on.
            </p>

            {/* Step status indicator */}
            <div className="mt-6 w-full rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Live Walkthrough</span>
                <span className="font-mono text-[#38BDF8]">{formattedTime} / 0:13</span>
              </div>
              <p className="text-slate-200 font-medium">
                {sec < 2
                  ? '1. Clicking Kairo on the Windows 11 desktop...'
                  : sec < 4
                    ? '2. Kairo opens with your screen context ready.'
                    : sec < 6
                      ? '3. Asking: "Which app is open on my screen?"'
                      : sec < 8
                        ? '4. Kairo scans the active Windows desktop...'
                        : '5. Instant answer: "You\'re viewing File Explorer."'}
              </p>
            </div>

            {/* Playback Controls */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0B1221] hover:bg-slate-100 active:scale-[0.98] transition px-4 py-2.5 text-sm font-semibold shadow-sm cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 active:scale-[0.98] transition px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Replay Demo
              </button>
            </div>
          </div>

          {/* Right Interactive Windows 11 Laptop Mockup */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto max-w-[640px]">
              {/* Laptop Bezel */}
              <div className="rounded-t-2xl bg-[#0F172A] p-2 sm:p-3 border border-slate-700/80 shadow-2xl">
                <div className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full bg-slate-600" />
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                  <Windows11Desktop
                    className="h-full w-full"
                    showFileExplorer={true}
                    kairoSelected={kairoSelected}
                    kairoOpenInTaskbar={isWindowOpen}
                    isScanning={isScanning}
                  >
                    {/* Floating Kairo Assistant Window */}
                    <AnimatePresence>
                      {isWindowOpen && (
                        <div className="absolute right-3 sm:right-5 top-3 sm:top-4 bottom-3 sm:bottom-4 w-[52%] sm:w-[46%] z-20 flex flex-col justify-center">
                          <KairoFloatingWindow
                            className="w-full h-full max-h-[295px]"
                            welcomeText={messages.length === 0 ? WELCOME_MSG : undefined}
                            messages={messages}
                            inputValue={
                              !promptSent ? USER_PROMPT.slice(0, promptCharCount) : ''
                            }
                            showCaret={isTypingPrompt}
                            isThinking={isThinking && !responseStarted}
                            mascotSize={58}
                            compact
                          />
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Animated Mouse Cursor */}
                    {cursorPos.visible && (
                      <div
                        className="absolute z-40 transition-none"
                        style={{
                          left: `${cursorPos.x}%`,
                          top: `${cursorPos.y}%`,
                        }}
                      >
                        <RealisticCursor clicking={kairoIconClicked || sendClicked} />
                      </div>
                    )}
                  </Windows11Desktop>
                </div>
              </div>

              {/* Laptop Base */}
              <div className="mx-auto h-3 w-[104%] -ml-[2%] rounded-b-xl bg-gradient-to-b from-slate-600 to-slate-800 shadow-lg flex items-center justify-center">
                <div className="h-1 w-16 rounded-full bg-slate-500/70" />
              </div>

              {/* Sleek Video-Style Timeline Bar */}
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2">
                <button
                  type="button"
                  onClick={handlePlayPause}
                  aria-label={isPlaying ? 'Pause demo' : 'Play demo'}
                  className="text-white hover:text-[#38BDF8] transition cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  {formattedTime} / 0:13
                </span>
                <div
                  className="relative flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    setElapsedMs(ratio * TOTAL_DURATION_MS);
                  }}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1E6BFF] to-[#38BDF8]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="Replay demo"
                  className="text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
