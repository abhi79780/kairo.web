import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, SendHorizontal } from 'lucide-react';
import { KairoMascot } from './KairoBrand';

export const HowItWorksSection: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const prefersReducedMotion = useReducedMotion();

  const cardVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: prefersReducedMotion ? 0 : i * 0.14,
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    }),
  };

  return (
    <section id="how-it-works" ref={ref} className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B1221]">
          How Kairo helps <span className="text-[#1E6BFF]">while you work.</span>
        </h2>
        <p className="mt-3 text-slate-600 text-base sm:text-lg">
          A simple, powerful flow that understands your screen and gives the right help, instantly.
        </p>
      </div>

      {/* 3 Connected Steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch relative">
        {/* Step 01 */}
        <motion.div
          custom={0}
          initial={prefersReducedMotion ? false : 'hidden'}
          animate={isInView ? 'visible' : undefined}
          variants={cardVariants}
          className="relative flex flex-col justify-between rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-6 shadow-xs"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1E6BFF] text-xs font-bold text-white">
                01
              </span>
              <h3 className="text-base font-bold text-[#0B1221]">Kairo sees your screen</h3>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              It looks at what&apos;s currently on your screen.
            </p>
          </div>

          {/* Mini Laptop Scan Visual */}
          <div className="relative mx-auto w-full max-w-[240px] rounded-xl bg-[#0F172A] p-2 border border-slate-700/60 shadow-md">
            <div className="relative h-24 rounded-md bg-gradient-to-br from-slate-100 to-blue-50 p-2.5 overflow-hidden">
              <div className="space-y-1.5">
                <div className="h-2 w-1/2 rounded bg-slate-300" />
                <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                <div className="h-1.5 w-2/3 rounded bg-slate-200" />
                <div className="h-1.5 w-3/4 rounded bg-slate-200" />
              </div>
              {/* Animated scan corners */}
              <motion.div
                animate={prefersReducedMotion ? undefined : { opacity: [0.45, 1, 0.45] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-2 rounded border border-[#1E6BFF]/50"
              >
                <span className="absolute -top-0.5 -left-0.5 h-2.5 w-2.5 border-t-2 border-l-2 border-[#1E6BFF]" />
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 border-t-2 border-r-2 border-[#1E6BFF]" />
                <span className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 border-b-2 border-l-2 border-[#1E6BFF]" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 border-b-2 border-r-2 border-[#1E6BFF]" />
              </motion.div>
            </div>
          </div>

          {/* Connector Arrow */}
          <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 shadow-xs">
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </motion.div>

        {/* Step 02 */}
        <motion.div
          custom={1}
          initial={prefersReducedMotion ? false : 'hidden'}
          animate={isInView ? 'visible' : undefined}
          variants={cardVariants}
          className="relative flex flex-col justify-between rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-6 shadow-xs"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1E6BFF] text-xs font-bold text-white">
                02
              </span>
              <h3 className="text-base font-bold text-[#0B1221]">
                Kairo understands the context
              </h3>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              Type a question about what you&apos;re doing.
            </p>
          </div>

          {/* Mini Prompt Input Visual */}
          <div className="my-auto rounded-2xl bg-white border border-slate-200/90 px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#0B1221] truncate">
              Which app is open on my screen?
            </span>
            <motion.span
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.1, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E6BFF] text-white"
            >
              <SendHorizontal className="h-3 w-3" />
            </motion.span>
          </div>

          <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 h-7 w-7 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 shadow-xs">
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </motion.div>

        {/* Step 03 */}
        <motion.div
          custom={2}
          initial={prefersReducedMotion ? false : 'hidden'}
          animate={isInView ? 'visible' : undefined}
          variants={cardVariants}
          className="relative flex flex-col justify-between rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-6 shadow-xs"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1E6BFF] text-xs font-bold text-white">
                03
              </span>
              <h3 className="text-base font-bold text-[#0B1221]">Get an instant answer</h3>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              Kairo understands the context and gives you an instant answer.
            </p>
          </div>

          {/* Mini Answer Bubble + Mascot */}
          <div className="my-auto flex items-center justify-center gap-2.5">
            <KairoMascot size={46} />
            <div className="rounded-2xl rounded-bl-sm bg-[#0B1221] px-3.5 py-2.5 text-xs font-semibold text-white shadow-md">
              You&apos;re viewing File Explorer.
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
