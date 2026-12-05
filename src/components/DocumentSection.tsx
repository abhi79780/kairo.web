import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
import { FileText, Image as ImageIcon } from 'lucide-react';
import { Windows11Desktop } from './Windows11Desktop';
import { KairoFloatingWindow, type ChatMessage } from './KairoFloatingWindow';
import { RealisticCursor } from './KairoBrand';

const IMAGE_DEMO_TOTAL_MS = 13000;
const IMAGE_QUESTION = 'What can you tell me about this mountain?';
const IMAGE_ANSWER =
  'This is a snow-covered mountain peak surrounded by rugged mountain ridges. The clear blue sky and bright sunlight suggest excellent visibility. The upper slopes are covered in fresh snow.';

export const DocumentSection: React.FC = () => {
  const [mode, setMode] = useState<'image' | 'document'>('image');
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.3 });
  const prefersReducedMotion = useReducedMotion();

  const [elapsedMs, setElapsedMs] = useState<number>(prefersReducedMotion ? 11000 : 0);

  useEffect(() => {
    if (prefersReducedMotion || !isInView || mode !== 'image') return;
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      setElapsedMs((prev) => {
        const next = prev + delta;
        return next >= IMAGE_DEMO_TOTAL_MS ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, mode, prefersReducedMotion]);

  const sec = elapsedMs / 1000;

  // Image-analysis timeline (0-13s):
  // 0-1.5s: Cursor moves to chat input
  // 1.5-3.8s: Types "What can you tell me about this mountain?"
  // 3.8-4.2s: Cursor moves to and clicks Send
  // 4.2-5.8s: Subtle image-analysis indicator on Photos window
  // 5.8-10.5s: Kairo response types smoothly
  // 10.5-13s: Hold completed conversation
  const isTypingPrompt = sec >= 1.5 && sec < 3.8;
  const promptChars =
    sec < 1.5
      ? 0
      : sec >= 3.8
        ? IMAGE_QUESTION.length
        : Math.floor(((sec - 1.5) / 2.3) * IMAGE_QUESTION.length);

  const sendClicked = sec >= 3.9 && sec < 4.3;
  const promptSent = sec >= 4.1;
  const isAnalyzing = sec >= 4.2 && sec < 5.8;
  const answerStarted = sec >= 5.8;
  const answerChars =
    sec < 5.8
      ? 0
      : sec >= 10.3
        ? IMAGE_ANSWER.length
        : Math.floor(((sec - 5.8) / 4.5) * IMAGE_ANSWER.length);

  // Smooth cursor path (%)
  let cursorPos = { x: 48, y: 55, visible: true };
  if (sec < 1.5) {
    const t = Math.min(1, sec / 1.2);
    const ease = 1 - Math.pow(1 - t, 3);
    cursorPos = {
      x: 42 + (70 - 42) * ease,
      y: 52 + (80 - 52) * ease,
      visible: true,
    };
  } else if (sec < 3.7) {
    cursorPos = { x: 70, y: 80, visible: true };
  } else if (sec < 4.35) {
    const t = Math.min(1, (sec - 3.7) / 0.25);
    cursorPos = {
      x: 70 + (89.5 - 70) * t,
      y: 80,
      visible: true,
    };
  } else {
    cursorPos = { x: 89.5, y: 80, visible: sec < 5.1 };
  }

  const imageMessages: ChatMessage[] = [];
  if (promptSent) {
    imageMessages.push({ id: 'img-u', sender: 'user', text: IMAGE_QUESTION });
  }
  if (isAnalyzing && !answerStarted) {
    imageMessages.push({ id: 'img-think', sender: 'kairo', text: 'Analyzing image...' });
  } else if (answerStarted) {
    imageMessages.push({
      id: 'img-k',
      sender: 'kairo',
      text: IMAGE_ANSWER.slice(0, answerChars),
    });
  }

  return (
    <section ref={sectionRef} className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Laptop Mockup */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-[560px]">
            <div className="rounded-t-2xl bg-[#0F172A] p-2 sm:p-2.5 border border-slate-700/70 shadow-[0_20px_50px_rgba(15,23,42,0.16)]">
              <div className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full bg-slate-600" />
              <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                <Windows11Desktop
                  className="h-full w-full"
                  showDocument={mode === 'document'}
                  kairoOpenInTaskbar={true}
                  compact
                >
                  {/* Windows Photos window when Image mode is active */}
                  {mode === 'image' && (
                    <div
                      className={`absolute left-14 top-2.5 w-[55%] h-[76%] rounded-lg bg-white/95 shadow-xl border overflow-hidden flex flex-col transition-all duration-300 ${
                        isAnalyzing
                          ? 'border-[#38BDF8] ring-2 ring-[#38BDF8]/50 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between bg-[#F3F6FA] px-2.5 py-1 border-b border-slate-200/80">
                        <div className="flex items-center gap-1.5">
                          <ImageIcon className="h-3 w-3 text-[#1E6BFF]" />
                          <span className="text-[10px] font-semibold text-slate-700">
                            Photos — alpine_peak.jpg
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">×</span>
                      </div>
                      <div className="relative flex-1 overflow-hidden bg-slate-900">
                        <img
                          src="/mountain-peak.jpg"
                          alt="Snow-covered alpine mountain peak under a clear blue sky"
                          className="h-full w-full object-cover"
                        />
                        {isAnalyzing && (
                          <div className="absolute top-2 left-2 rounded-full bg-[#0B1221]/85 border border-[#38BDF8]/50 px-2 py-0.5 text-[8.5px] font-semibold text-[#38BDF8] backdrop-blur-xs animate-pulse">
                            Analyzing image...
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Kairo Floating Summary / Answer Window */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={mode}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      className="absolute right-2 sm:right-2.5 top-2 bottom-2 sm:top-2.5 sm:bottom-2.5 w-[57%] sm:w-[54%] z-20 flex items-center"
                    >
                      {mode === 'image' ? (
                        <KairoFloatingWindow
                          className="w-full h-full max-h-full sm:max-h-[265px]"
                          mascotSize={36}
                          compact
                          welcomeText={
                            imageMessages.length === 0
                              ? 'Hey! How can I help you today?'
                              : undefined
                          }
                          messages={imageMessages}
                          inputValue={
                            !promptSent ? IMAGE_QUESTION.slice(0, promptChars) : ''
                          }
                          showCaret={isTypingPrompt}
                          isThinking={isAnalyzing && !answerStarted}
                        />
                      ) : (
                        <KairoFloatingWindow
                          className="w-full h-full max-h-full sm:max-h-[245px]"
                          mascotSize={34}
                          compact
                          messages={[
                            {
                              id: 'doc-u',
                              sender: 'user',
                              text: 'Summarize this report',
                            },
                            {
                              id: 'doc-k',
                              sender: 'kairo',
                              text: "Here's a quick summary: • Revenue grew by 18% • User engagement increased • New features were launched",
                            },
                          ]}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Animated Cursor for Image Analysis */}
                  {mode === 'image' && cursorPos.visible && !prefersReducedMotion && (
                    <div
                      className="absolute z-40 transition-none"
                      style={{ left: `${cursorPos.x}%`, top: `${cursorPos.y}%` }}
                    >
                      <RealisticCursor clicking={sendClicked} />
                    </div>
                  )}
                </Windows11Desktop>
              </div>
            </div>
            <div className="mx-auto h-2.5 w-[104%] -ml-[2%] rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-md" />
          </div>
        </div>

        {/* Right Copy & Mode Toggle */}
        <div className="lg:col-span-6 text-left">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B1221] leading-tight">
            Turn information <span className="text-[#1E6BFF]">into answers.</span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
            Read and understand documents, images and on-screen content, then get clear, helpful answers — right where you work.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setMode('document')}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                mode === 'document'
                  ? 'bg-[#EAF2FF] border-[#1E6BFF]/40 text-[#1E6BFF] shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="h-4 w-4" />
              Document understanding
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('image');
                setElapsedMs(0);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                mode === 'image'
                  ? 'bg-[#EAF2FF] border-[#1E6BFF]/40 text-[#1E6BFF] shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              Image analysis
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
