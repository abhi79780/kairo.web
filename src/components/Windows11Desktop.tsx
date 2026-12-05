import React from 'react';
import { Folder, FileText, Trash2, Wifi, Volume2, BatteryCharging, Search } from 'lucide-react';
import { KairoAppIcon, WindowsLogo } from './KairoBrand';

interface Windows11DesktopProps {
  children?: React.ReactNode;
  kairoSelected?: boolean;
  kairoOpenInTaskbar?: boolean;
  showFileExplorer?: boolean;
  showVSCode?: boolean;
  highlightCodeSection?: boolean;
  showDocument?: boolean;
  isScanning?: boolean;
  subtleWindowScan?: boolean;
  compact?: boolean;
  className?: string;
}

export const Windows11Desktop: React.FC<Windows11DesktopProps> = ({
  children,
  kairoSelected = false,
  kairoOpenInTaskbar = false,
  showFileExplorer = false,
  showVSCode = false,
  highlightCodeSection = false,
  showDocument = false,
  isScanning = false,
  subtleWindowScan = false,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`relative overflow-hidden win11-wallpaper select-none flex flex-col justify-between ${className}`}
    >
      {/* Windows 11 Bloom abstract folded ribbon */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78%] h-[78%] rounded-full opacity-60 blur-xl"
          style={{
            background:
              'radial-gradient(circle at 45% 45%, #bfdbfe 0%, #3b82f6 42%, #1d4ed8 72%, transparent 100%)',
          }}
        />
        <svg
          viewBox="0 0 600 400"
          className="absolute inset-0 w-full h-full opacity-55"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="bloom1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#2563EB" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="bloom2" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#3B82F6" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          <path
            d="M270 190 C220 110, 310 55, 385 110 C455 160, 410 275, 325 270 C245 265, 290 215, 270 190 Z"
            fill="url(#bloom1)"
          />
          <path
            d="M240 215 C195 155, 260 115, 330 155 C395 190, 375 295, 295 290 C220 285, 260 235, 240 215 Z"
            fill="url(#bloom2)"
          />
        </svg>
      </div>

      {/* Subtle screen scanning overlay when Kairo reads the screen */}
      {isScanning && (
        <div className="pointer-events-none absolute inset-3 z-30 rounded-lg border-2 border-[#38BDF8]/80 shadow-[0_0_24px_rgba(56,189,248,0.45)] animate-pulse">
          <div className="absolute -top-0.5 -left-0.5 w-4 h-4 border-t-2 border-l-2 border-[#38BDF8]" />
          <div className="absolute -top-0.5 -right-0.5 w-4 h-4 border-t-2 border-r-2 border-[#38BDF8]" />
          <div className="absolute -bottom-0.5 -left-0.5 w-4 h-4 border-b-2 border-l-2 border-[#38BDF8]" />
          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 border-b-2 border-r-2 border-[#38BDF8]" />
          <div className="absolute top-2 right-2 rounded-full bg-[#0B1221]/85 px-2.5 py-0.5 text-[10px] font-medium text-[#38BDF8] backdrop-blur-sm border border-[#38BDF8]/40">
            Reading screen...
          </div>
        </div>
      )}

      {/* Desktop Area */}
      <div className="relative z-10 flex-1 p-3 sm:p-4">
        {/* Left-column Windows 11 desktop icons */}
        <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-3'} w-14 sm:w-16`}>
          <div className="flex flex-col items-center gap-0.5 rounded-md p-1 text-center">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-white/80 shadow-sm">
              <Trash2 className="h-4 w-4 text-slate-600" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] leading-tight">
              Recycle Bin
            </span>
          </div>

          <div className="flex flex-col items-center gap-0.5 rounded-md p-1 text-center">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-amber-100/95 shadow-sm">
              <Folder className="h-4 w-4 text-amber-500 fill-amber-400" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] leading-tight">
              Files
            </span>
          </div>

          {/* Actual Kairo Desktop Icon */}
          <div
            className={`flex flex-col items-center gap-0.5 rounded-md p-1 text-center transition-all ${
              kairoSelected
                ? 'bg-white/25 ring-1 ring-white/70 backdrop-blur-xs'
                : ''
            }`}
          >
            <KairoAppIcon withTile size={compact ? 18 : 22} className="!p-1.5" />
            <span className="text-[9px] sm:text-[10px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] leading-tight">
              Kairo
            </span>
          </div>
        </div>

        {/* Optional Open File Explorer Window (Demo 1 & Demo 2) */}
        {showFileExplorer && (
          <div
            className={`absolute ${
              compact
                ? 'left-16 top-3 w-[64%] h-[68%]'
                : 'left-20 sm:left-24 top-4 sm:top-6 w-[60%] sm:w-[56%] h-[72%]'
            } rounded-lg bg-white/95 backdrop-blur-md shadow-xl border overflow-hidden flex flex-col transition-all duration-300 ${
              subtleWindowScan
                ? 'border-[#38BDF8] ring-2 ring-[#38BDF8]/50 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                : 'border-slate-200/90'
            }`}
          >
            {/* File Explorer Titlebar */}
            <div className="flex items-center justify-between bg-[#F3F6FA] px-2.5 py-1.5 border-b border-slate-200/80">
              <div className="flex items-center gap-1.5">
                <Folder className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-700">
                  File Explorer
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span>—</span>
                <span>□</span>
                <span>×</span>
              </div>
            </div>
            {/* Path Bar */}
            <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-2.5 py-1 text-[9px] text-slate-500">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                Home &gt; Documents &gt; Projects
              </span>
            </div>
            {/* Content */}
            <div className="flex flex-1 overflow-hidden">
              <div className="hidden sm:flex w-24 flex-col gap-1 border-r border-slate-100 bg-slate-50/70 p-2 text-[9px] text-slate-600">
                <span className="font-medium text-slate-800">Quick access</span>
                <span>Desktop</span>
                <span className="rounded bg-blue-50 px-1 py-0.5 font-medium text-[#1E6BFF]">
                  Documents
                </span>
                <span>Downloads</span>
              </div>
              <div className="flex-1 p-2.5 grid grid-cols-2 gap-2 content-start">
                {[
                  { name: 'Q4_Report.pdf', type: 'pdf' },
                  { name: 'Product_Specs', type: 'folder' },
                  { name: 'Release_Notes.md', type: 'doc' },
                  { name: 'Design_Assets', type: 'folder' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center gap-1.5 rounded-md border border-slate-100 bg-slate-50/60 px-2 py-1.5"
                  >
                    {item.type === 'folder' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-amber-500 fill-amber-400" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#1E6BFF]" />
                    )}
                    <span className="truncate text-[9px] font-medium text-slate-700">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Optional Open Visual Studio Code Window (Hero Demo) */}
        {showVSCode && (
          <div
            className={`absolute left-[64px] sm:left-[74px] top-2 sm:top-3 right-2 sm:right-auto sm:w-[76%] h-[80%] sm:h-[82%] rounded-lg bg-[#1E1E1E] shadow-2xl border overflow-hidden flex flex-col transition-all duration-300 ${
              subtleWindowScan
                ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/60 shadow-[0_0_20px_rgba(56,189,248,0.28)]'
                : 'border-slate-700/80'
            }`}
          >
            {/* VS Code Title Bar */}
            <div className="flex items-center justify-between bg-[#252526] px-2.5 py-1 border-b border-black/40">
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#007ACC]" />
                <span className="text-[9px] font-medium text-slate-300">
                  processInput.js — kairo-app — Visual Studio Code
                </span>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-slate-400">
                <span>—</span>
                <span>□</span>
                <span>×</span>
              </div>
            </div>

            {/* VS Code Main Body */}
            <div className="flex flex-1 min-h-0">
              {/* Left Explorer Sidebar */}
              <div className="hidden sm:flex w-24 shrink-0 flex-col bg-[#252526] border-r border-black/30 p-1.5 text-left">
                <div className="text-[7px] font-semibold uppercase tracking-wider text-slate-400 mb-1 px-1">
                  Explorer
                </div>
                <div className="text-[8px] font-bold text-slate-200 px-1 py-0.5">
                  ▾ KAIRO-APP
                </div>
                <div className="pl-2 space-y-0.5 text-[8px] text-slate-400">
                  <div className="text-slate-300">▾ src</div>
                  <div className="pl-2 rounded bg-[#37373D] text-white font-medium py-0.5 px-1">
                    JS processInput.js
                  </div>
                  <div className="pl-2 px-1">JS validator.js</div>
                  <div className="px-1">{} package.json</div>
                </div>
              </div>

              {/* Editor + Terminal Column */}
              <div className="flex-1 flex flex-col min-w-0 bg-[#1E1E1E]">
                {/* Editor Tab */}
                <div className="flex items-center bg-[#252526] border-b border-black/30">
                  <div className="bg-[#1E1E1E] border-t border-[#007ACC] px-2.5 py-1 text-[8px] font-medium text-slate-200">
                    processInput.js
                  </div>
                </div>

                {/* Syntax-Highlighted Code */}
                <div className="relative flex-1 px-2 py-1.5 font-mono text-[8px] sm:text-[8.5px] leading-[1.45] text-left overflow-hidden">
                  <div
                    className={`rounded px-1 py-0.5 transition-all duration-300 ${
                      highlightCodeSection
                        ? 'bg-[#1E6BFF]/25 ring-1 ring-[#38BDF8]/70'
                        : 'bg-transparent'
                    }`}
                  >
                    <div className="flex gap-2">
                      <span className="text-slate-600 select-none">1</span>
                      <span>
                        <span className="text-[#569CD6]">export function</span>{' '}
                        <span className="text-[#DCDCAA]">processInput</span>
                        <span className="text-slate-300">(data) {'{'}</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-slate-600 select-none">2</span>
                      <span className="pl-2">
                        <span className="text-[#C586C0]">if</span>{' '}
                        <span className="text-slate-300">(!</span>
                        <span className="text-[#DCDCAA]">validate</span>
                        <span className="text-slate-300">(data))</span>{' '}
                        <span className="text-[#C586C0]">return null</span>
                        <span className="text-slate-300">;</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-slate-600 select-none">3</span>
                      <span className="pl-2">
                        <span className="text-[#569CD6]">const</span>{' '}
                        <span className="text-[#9CDCFE]">clean</span>{' '}
                        <span className="text-slate-300">= data.</span>
                        <span className="text-[#DCDCAA]">trim</span>
                        <span className="text-slate-300">();</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-slate-600 select-none">4</span>
                      <span className="pl-2">
                        <span className="text-[#C586C0]">return</span>{' '}
                        <span className="text-[#DCDCAA]">formatResult</span>
                        <span className="text-slate-300">(clean);</span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-slate-600 select-none">5</span>
                      <span className="text-slate-300">{'}'}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Terminal Panel */}
                <div className="h-[30%] bg-[#18181B] border-t border-slate-700/70 px-2.5 py-1 text-left font-mono text-[7.5px] sm:text-[8px]">
                  <div className="flex items-center gap-3 text-[7px] uppercase tracking-wider text-slate-400 mb-0.5">
                    <span className="text-slate-200 border-b border-[#007ACC] pb-0.5">
                      Terminal
                    </span>
                    <span>Output</span>
                  </div>
                  <div className="text-slate-300 truncate">
                    <span className="text-emerald-400">PS C:\kairo-app&gt;</span> npm test
                  </div>
                  <div className="text-emerald-400 truncate">
                    ✓ 12 tests passed (0.4s)
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Optional Open Document Window (Document Understanding / Demo 2) */}
        {showDocument && (
          <div
            className={`absolute ${
              compact
                ? 'left-14 top-3 w-[68%] h-[72%]'
                : 'left-20 top-5 w-[56%] h-[74%]'
            } rounded-lg bg-white/95 backdrop-blur-md shadow-xl border border-slate-200/90 overflow-hidden flex flex-col`}
          >
            <div className="flex items-center justify-between bg-[#F3F6FA] px-2.5 py-1.5 border-b border-slate-200/80">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-rose-500 text-[7px] font-bold text-white">
                  PDF
                </span>
                <span className="text-[10px] font-semibold text-slate-700">
                  Report.pdf
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span>—</span>
                <span>□</span>
                <span>×</span>
              </div>
            </div>
            <div className="p-3 space-y-2 text-left">
              <div className="text-[11px] font-bold text-slate-900">Quarterly Report</div>
              <div className="text-[9px] font-semibold text-slate-600">Executive Summary</div>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-slate-200" />
                <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                <div className="h-1.5 w-4/6 rounded bg-slate-200" />
              </div>
              <div className="pt-1 flex items-end gap-1.5 h-10">
                <div className="w-3 h-4 rounded-t bg-[#93C5FD]" />
                <div className="w-3 h-6 rounded-t bg-[#60A5FA]" />
                <div className="w-3 h-8 rounded-t bg-[#3B82F6]" />
                <div className="w-3 h-10 rounded-t bg-[#1E6BFF]" />
              </div>
            </div>
          </div>
        )}

        {/* Floating Kairo Assistant Window / Cursor / Overlays */}
        {children}
      </div>

      {/* Windows 11 Taskbar */}
      <div
        className={`relative z-20 flex items-center justify-between bg-white/80 backdrop-blur-md border-t border-white/60 px-2.5 ${
          compact ? 'h-6' : 'h-7 sm:h-8'
        }`}
      >
        {/* Left weather/widget spacer */}
        <div className="hidden sm:flex items-center gap-1 text-[9px] font-medium text-slate-600 w-16">
          <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
          <span>72°F</span>
        </div>

        {/* Centered Windows 11 Taskbar Icons */}
        <div className="mx-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded text-[#0078D4]">
            <WindowsLogo size={compact ? 11 : 13} />
          </div>
          <div className="flex h-5 w-5 items-center justify-center rounded text-slate-600">
            <Search className="h-3 w-3" />
          </div>
          <div className="flex h-5 w-5 items-center justify-center rounded">
            <Folder className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
          </div>
          {kairoOpenInTaskbar && (
            <div className="relative flex h-5 w-5 items-center justify-center rounded bg-slate-200/70">
              <KairoAppIcon size={compact ? 12 : 14} />
              <span className="absolute -bottom-0.5 h-0.5 w-2 rounded-full bg-[#1E6BFF]" />
            </div>
          )}
        </div>

        {/* System Tray */}
        <div className="flex items-center gap-1.5 text-[9px] font-medium text-slate-700 w-16 justify-end">
          <Wifi className="hidden sm:block h-2.5 w-2.5" />
          <Volume2 className="hidden sm:block h-2.5 w-2.5" />
          <BatteryCharging className="hidden sm:block h-2.5 w-2.5" />
          <span>10:24 AM</span>
        </div>
      </div>
    </div>
  );
};
