import React from 'react';
import { motion } from 'framer-motion';
import { Plus, SendHorizontal } from 'lucide-react';
import { KairoAppIcon, KairoMascot } from './KairoBrand';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'kairo';
  text: string;
}

interface KairoFloatingWindowProps {
  messages?: ChatMessage[];
  welcomeText?: string;
  inputValue?: string;
  showCaret?: boolean;
  isThinking?: boolean;
  mascotSize?: number;
  className?: string;
  compact?: boolean;
}

export const KairoFloatingWindow: React.FC<KairoFloatingWindowProps> = ({
  messages = [],
  welcomeText,
  inputValue = '',
  showCaret = false,
  isThinking = false,
  mascotSize = 68,
  className = '',
  compact = false,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 10 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-xl bg-white/95 backdrop-blur-md shadow-[0_20px_50px_rgba(11,18,33,0.28)] border border-slate-200/90 overflow-hidden flex flex-col ${className}`}
    >
      {/* Window Title Bar */}
      <div
        className={`flex items-center justify-between border-b border-slate-100 bg-white/90 ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <KairoAppIcon size={compact ? 14 : 16} />
          <span
            className={`font-semibold text-[#0B1221] ${
              compact ? 'text-[11px]' : 'text-xs'
            }`}
          >
            Kairo
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] text-slate-400">
          <span className="leading-none">—</span>
          <span className="leading-none text-[10px]">□</span>
          <span className="leading-none">×</span>
        </div>
      </div>

      {/* Chat / Mascot Body */}
      <div
        className={`flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/70 ${
          compact ? 'p-2.5 gap-2' : 'p-3.5 gap-2.5'
        }`}
      >
        <div className="flex flex-col items-center justify-center gap-2">
          {/* Mascot at top when welcomeText or initial greeting */}
          {(welcomeText || messages.length === 0) && (
            <KairoMascot size={mascotSize} isThinking={isThinking} />
          )}

          {welcomeText && (
            <div
              className={`w-full rounded-xl bg-slate-100/90 border border-slate-200/70 text-center text-[#0B1221] font-medium leading-snug ${
                compact ? 'px-2.5 py-1.5 text-[10px]' : 'px-3 py-2 text-[11px] sm:text-xs'
              }`}
            >
              {welcomeText}
            </div>
          )}

          {/* Chat messages */}
          {messages.length > 0 && (
            <div className="w-full flex flex-col gap-2">
              {messages.map((msg) =>
                msg.sender === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div
                      className={`max-w-[88%] rounded-2xl rounded-br-sm bg-slate-100 border border-slate-200/80 text-[#0B1221] font-medium leading-tight ${
                        compact ? 'px-2 py-1 text-[8.5px] sm:px-2.5 sm:py-1.5 sm:text-[10px]' : 'px-3 py-1.5 text-[11px] sm:text-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-end gap-2">
                    <div className="shrink-0">
                      <KairoMascot
                        size={compact ? 26 : 32}
                        animateIdle={false}
                        isThinking={isThinking}
                      />
                    </div>
                    <div
                      className={`max-w-[88%] rounded-2xl rounded-bl-sm bg-[#0B1221] text-white font-medium shadow-sm leading-snug ${
                        compact ? 'px-2 py-1 text-[8.5px] sm:px-2.5 sm:py-1.5 sm:text-[10px]' : 'px-3 py-2 text-[11px] sm:text-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Chat Input Bar */}
        <div
          className={`flex items-center gap-1.5 rounded-full border border-slate-200 bg-white shadow-xs ${
            compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
          }`}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Plus className="h-3 w-3" />
          </span>
          <div
            className={`flex-1 truncate text-left ${
              inputValue ? 'text-[#0B1221] font-medium' : 'text-slate-400'
            } ${compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'}`}
          >
            {inputValue || 'Ask anything...'}
            {showCaret && (
              <span className="ml-0.5 inline-block h-3 w-[1.5px] bg-[#1E6BFF] align-middle animate-pulse" />
            )}
          </div>
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
              inputValue
                ? 'bg-[#1E6BFF] text-white'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <SendHorizontal className="h-3 w-3" />
          </span>
        </div>
      </div>
    </motion.div>
  );
};
