import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { PlayCircle, Layers, ShieldCheck } from 'lucide-react';
import { KairoMascot, WindowsLogo, RealisticCursor } from './KairoBrand';
import { Windows11Desktop } from './Windows11Desktop';
import { KairoFloatingWindow, type ChatMessage } from './KairoFloatingWindow';

interface HeroSectionProps {
  onDownloadClick: () => void;
}

const HERO_TOTAL_MS = 14000;
const HERO_WELCOME = 'Hey! How can I help you today?';
const HERO_QUESTION = 'Can you explain what this code does?';
const HERO_ANSWER =
  'This function processes user input, validates the data, and returns the result. I can also help you improve it.';

export const HeroSection: React.FC<HeroSectionProps> = ({ onDownloadClick }) => {
  const prefersReducedMotion = useReducedMotion();
  const laptopRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(laptopRef, { amount: 0.25 });

  const [elapsedMs, setElapsedMs] = useState<number>(prefersReducedMotion ? 12000 : 0);

  useEffect(() => {
    if (prefersReducedMotion || !isInView) return;
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      setElapsedMs((prev) => {
        const next = prev + delta;
        return next >= HERO_TOTAL_MS ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, prefersReducedMotion]);

  const sec = elapsedMs / 1000;

  // 0-2s: VS Code open on Windows 11 desktop, cursor moves to Kairo icon
  // 2-4s: Cursor clicks Kairo, assistant opens with welcome message
  // 4-6.5s: Cursor moves to input, types question, clicks Send
  // 6.5-8s: Subtle code highlight & analysis
  // 8-11.5s: Kairo response types smoothly
  // 11.5-14s: Show "Your screen, understood." and hold before smooth loop
  const kairoSelected = sec >= 1.85 && sec < 2.8;
  const kairoClicked = sec >= 2.0 && sec < 2.35;
  const isWindowOpen = sec >= 2.2;
  const isTypingPrompt = sec >= 4.1 && sec < 6.0;
  const promptChars =
    sec < 4.1
      ? 0
      : sec >= 6.0
        ? HERO_QUESTION.length
        : Math.floor(((sec - 4.1) / 1.9) * HERO_QUESTION.length);

  const sendClicked = sec >= 6.0 && sec < 6.4;
  const promptSent = sec >= 6.2;
  const isAnalyzing = sec >= 6.35 && sec < 8.1;
  const highlightCode = sec >= 6.5 && sec < 11.5;
  const answerStarted = sec >= 8.1;
  const answerChars =
    sec < 8.1
      ? 0
      : sec >= 11.1
        ? HERO_ANSWER.length
        : Math.floor(((sec - 8.1) / 3.0) * HERO_ANSWER.length);

  const showClosingBadge = sec >= 11.4;

  // Smooth cursor path (%)
  let cursorPos = { x: 78, y: 80, visible: true };
  if (sec < 0.25) {
    cursorPos = { x: 80, y: 82, visible: true };
  } else if (sec < 2.0) {
    const t = Math.min(1, (sec - 0.25) / 1.5);
    const ease = 1 - Math.pow(1 - t, 3);
    cursorPos = {
      x: 80 + (7.5 - 80) * ease,
      y: 82 + (52 - 82) * ease,
      visible: true,
    };
  } else if (sec < 3.6) {
    cursorPos = { x: 7.5, y: 52, visible: true };
  } else if (sec < 4.15) {
    const t = Math.min(1, (sec - 3.6) / 0.55);
    const ease = 1 - Math.pow(1 - t, 3);
    cursorPos = {
      x: 7.5 + (68 - 7.5) * ease,
      y: 52 + (78 - 52) * ease,
      visible: true,
    };
  } else if (sec < 5.8) {
    cursorPos = { x: 68, y: 78, visible: true };
  } else if (sec < 6.45) {
    const t = Math.min(1, (sec - 5.8) / 0.25);
    cursorPos = {
      x: 68 + (87.5 - 68) * t,
      y: 78,
      visible: true,
    };
  } else {
    cursorPos = { x: 87.5, y: 78, visible: sec < 7.1 };
  }

  const messages: ChatMessage[] = [];
  if (promptSent) {
    messages.push({ id: 'hero-u1', sender: 'user', text: HERO_QUESTION });
  }
  if (isAnalyzing && !answerStarted) {
    messages.push({ id: 'hero-think', sender: 'kairo', text: 'Reading code...' });
  } else if (answerStarted) {
    messages.push({
      id: 'hero-k1',
      sender: 'kairo',
      text: HERO_ANSWER.slice(0, answerChars),
    });
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#EAF2FF] via-[#F4F8FF] to-white pt-10 pb-14 sm:pt-14 sm:pb-20">
      {/* Subtle ambient light-blue wave shapes */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-[460px] w-[460px] rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, #BFDBFE 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute top-32 -left-24 h-[360px] w-[360px] rounded-full opacity-40 blur-3xl"
        style={{ background: 'radial-gradient(circle, #DBEAFE 0%, transparent 70%)' }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 text-left"
          >
            <div className="inline-flex items-center rounded-full bg-[#DCE9FF] border border-[#BFDBFE] px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#1E6BFF] mb-5">
              Your Screen AI Assistant
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#0B1221] leading-[1.06]">
              Your screen,
              <br />
              <span className="text-[#1E6BFF]">understood.</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-md">
              A fast, private Windows AI assistant that sees what you&apos;re working on and helps you instantly.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onDownloadClick}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#1E6BFF] hover:bg-[#1557D6] active:scale-[0.98] text-white font-semibold px-5 py-3 text-sm sm:text-[15px] shadow-[0_10px_25px_rgba(30,107,255,0.28)] transition cursor-pointer"
              >
                <WindowsLogo size={16} />
                Download for Windows
              </button>

              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-[#0B1221] font-semibold px-4 py-3 text-sm sm:text-[15px] shadow-xs transition"
              >
                <PlayCircle className="h-4 w-4 text-[#1E6BFF]" />
                See how it works
              </a>
            </div>

            {/* Trust Badges */}
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs font-medium text-slate-600">
              <div className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-[#1E6BFF]" />
                <span>Local AI capabilities</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#1E6BFF]" />
                <span>Screen-sharing protection</span>
              </div>
              <div className="flex items-center gap-1.5">
                <WindowsLogo size={13} className="text-[#1E6BFF]" />
                <span>Windows desktop</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column — Realistic Windows Laptop with VS Code + Original Kairo Mascot */}
          <motion.div
            ref={laptopRef}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 relative"
          >
            <div className="relative mx-auto max-w-[600px] pl-4 sm:pl-8">
              {/* Laptop Screen */}
              <div className="rounded-t-2xl bg-[#0F172A] p-2 sm:p-2.5 border border-slate-700/60 shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
                <div className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full bg-slate-600" />
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                  <Windows11Desktop
                    className="h-full w-full"
                    showFileExplorer={false}
                    showVSCode={true}
                    highlightCodeSection={highlightCode}
                    kairoSelected={kairoSelected}
                    kairoOpenInTaskbar={isWindowOpen}
                    subtleWindowScan={isAnalyzing}
                    compact
                  >
                    {/* Floating Kairo Assistant Window */}
                    <AnimatePresence>
                      {isWindowOpen && (
                        <div className="absolute right-2 sm:right-3.5 top-2 sm:top-2.5 bottom-2 sm:bottom-2.5 w-[56%] sm:w-[50%] z-20 flex items-center">
                          <KairoFloatingWindow
                            className="w-full h-full max-h-full sm:max-h-[275px]"
                            welcomeText={messages.length === 0 ? HERO_WELCOME : undefined}
                            messages={messages}
                            inputValue={
                              !promptSent ? HERO_QUESTION.slice(0, promptChars) : ''
                            }
                            showCaret={isTypingPrompt}
                            isThinking={isAnalyzing && !answerStarted}
                            mascotSize={44}
                            compact
                          />
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Closing "Your screen, understood." pill */}
                    <AnimatePresence>
                      {showClosingBadge && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          transition={{ duration: 0.25 }}
                          className="absolute left-[64px] sm:left-[74px] bottom-2 sm:bottom-2.5 z-30 rounded-full bg-[#0B1221]/90 border border-[#38BDF8]/40 px-2 sm:px-3 py-0.5 sm:py-1 text-[8px] sm:text-[10px] font-semibold text-white shadow-lg backdrop-blur-xs"
                        >
                          Your screen, <span className="text-[#38BDF8]">understood.</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Animated Windows Cursor */}
                    {cursorPos.visible && !prefersReducedMotion && (
                      <div
                        className="absolute z-40 transition-none"
                        style={{
                          left: `${cursorPos.x}%`,
                          top: `${cursorPos.y}%`,
                        }}
                      >
                        <RealisticCursor clicking={kairoClicked || sendClicked} />
                      </div>
                    )}
                  </Windows11Desktop>
                </div>
              </div>

              {/* Laptop Base */}
              <div className="mx-auto h-3 w-[104%] -ml-[2%] rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-md flex items-center justify-center">
                <div className="h-1 w-16 rounded-full bg-slate-500/40" />
              </div>

              {/* Original Kairo Mascot beside the Windows laptop */}
              <div className="absolute -left-2 -bottom-4 sm:-left-4 sm:-bottom-3 z-30">
                <KairoMascot size={74} className="w-[74px] h-[74px] sm:w-[118px] sm:h-[118px] drop-shadow-xl" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
