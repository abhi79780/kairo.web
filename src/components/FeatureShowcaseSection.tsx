import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Monitor,
  Code2,
  Image as ImageIcon,
  FileText,
  EyeOff,
  WifiOff,
  Mountain,
} from 'lucide-react';
import { KairoMascot } from './KairoBrand';

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  preview: React.ReactNode;
}

export const FeatureShowcaseSection: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  const features: FeatureItem[] = [
    {
      title: 'Understand Your Screen',
      description: "Ask about what's on your screen and get instant answers.",
      icon: <Monitor className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="self-end rounded-lg bg-white border border-slate-200 px-2 py-1 text-[9px] font-medium text-slate-700 shadow-2xs">
            Which app is open?
          </div>
          <div className="flex items-center gap-1.5">
            <KairoMascot size={22} animateIdle={false} />
            <div className="rounded-lg bg-[#0B1221] px-2 py-1 text-[9px] font-medium text-white">
              You&apos;re viewing File Explorer.
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Explain Code',
      description: 'Get clear, simple explanations for your code.',
      icon: <Code2 className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-[#0B1221] p-2.5 font-mono text-[9px] text-slate-200 flex flex-col justify-between overflow-hidden">
          <div className="space-y-0.5 leading-tight">
            <div>
              <span className="text-sky-400">def</span>{' '}
              <span className="text-amber-300">greet</span>():
            </div>
            <div className="pl-2 text-emerald-300">return &quot;Hello&quot;</div>
          </div>
          <div className="rounded-md bg-white/10 border border-white/10 px-2 py-1 font-sans text-[9px] text-sky-200">
            Returns a greeting string.
          </div>
        </div>
      ),
    },
    {
      title: 'Read Images',
      description: 'Ask questions about any image on your screen.',
      icon: <ImageIcon className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-gradient-to-br from-sky-200 via-blue-300 to-indigo-500 p-2 flex items-center justify-center overflow-hidden">
          <Mountain className="h-10 w-10 text-white/90 drop-shadow" />
          <motion.div
            animate={prefersReducedMotion ? undefined : { opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-2 rounded-lg border border-white/70"
          />
        </div>
      ),
    },
    {
      title: 'Summarize Documents',
      description: 'Turn long documents into clear, concise summaries.',
      icon: <FileText className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-rose-500 px-1 py-0.5 text-[7px] font-bold text-white">
              PDF
            </span>
            <span className="text-[9px] font-semibold text-slate-700">Report.pdf</span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded bg-slate-200" />
            <div className="h-1.5 w-4/5 rounded bg-slate-200" />
            <div className="h-1.5 w-3/5 rounded bg-[#1E6BFF]/40" />
          </div>
        </div>
      ),
    },
    {
      title: 'Hide During Screen Sharing',
      description: "Automatically stay hidden when you're sharing your screen.",
      icon: <EyeOff className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-[#0B1221] p-2.5 flex flex-col items-center justify-center gap-1.5 overflow-hidden">
          <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[8px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            You are sharing
          </div>
          <KairoMascot size={28} animateIdle={false} />
        </div>
      ),
    },
    {
      title: 'Works Offline',
      description: "Use Kairo's local AI capabilities without a constant internet connection.",
      icon: <WifiOff className="h-4 w-4 text-[#1E6BFF]" />,
      preview: (
        <div className="relative h-full w-full rounded-xl bg-[#0B1221] p-2.5 flex flex-col items-center justify-center gap-1 text-center overflow-hidden">
          <span className="rounded-full bg-[#1E6BFF]/25 border border-[#38BDF8]/40 px-2 py-0.5 text-[9px] font-semibold text-[#38BDF8]">
            Offline Mode
          </span>
          <span className="text-[9px] font-medium text-slate-300">
            Local AI capabilities
          </span>
        </div>
      ),
    },
  ];

  return (
    <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B1221]">
          Everything you need in <span className="text-[#1E6BFF]">one assistant.</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {features.map((feature) => (
          <motion.div
            key={feature.title}
            whileHover={prefersReducedMotion ? undefined : { y: -3 }}
            transition={{ duration: 0.2 }}
            className="group rounded-2xl bg-[#F8FAFF] hover:bg-white border border-slate-200/80 hover:border-[#1E6BFF]/35 p-4 shadow-xs hover:shadow-md transition-all flex items-stretch gap-3.5"
          >
            <div className="flex-1 flex flex-col justify-between text-left py-0.5">
              <div>
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF2FF] mb-2.5">
                  {feature.icon}
                </div>
                <h3 className="text-sm font-bold text-[#0B1221]">{feature.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>

            <div className="w-[132px] h-[94px] shrink-0 self-center">
              {feature.preview}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
