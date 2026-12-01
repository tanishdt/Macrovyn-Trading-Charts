import React from 'react';
import { X, ExternalLink, ShieldCheck } from 'lucide-react';
import { useChartStore } from '@/store/useChartStore';

export const AboutModal: React.FC = () => {
  const { isAboutOpen, setAboutOpen } = useChartStore();

  if (!isAboutOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setAboutOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden flex flex-col text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-md bg-[#10141d] border border-[#2d3748] flex items-center justify-center">
              <span className="text-[#00dc82] font-bold text-xs">M</span>
            </div>
            <span className="font-bold text-sm text-[var(--text-primary)]">
              About Macrovyn Charts
            </span>
          </div>
          <button
            onClick={() => setAboutOpen(false)}
            className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[70vh] text-[var(--text-secondary)] leading-relaxed">
          <p>
            <strong className="text-[var(--text-primary)]">Macrovyn Charts</strong> is a free, self-hosted, open-source financial charting platform built for the Macrovyn ecosystem by <strong className="text-[var(--text-primary)]">Tanish Vijayvargiya</strong> (The DT Innovations, Jaipur).
          </p>

          <div className="p-3 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] space-y-2">
            <div className="font-bold text-[var(--text-primary)] flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-green)]" />
              <span>Always-Free Data & Open-Source Stack</span>
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-[11px]">
              <li>
                <strong className="text-[var(--text-primary)]">Binance Public API & WebSocket:</strong> Direct zero-cost exchange market data and live spot ticks for digital assets.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Central Bank Public Feeds:</strong> Official macroeconomic releases via St. Louis Federal Reserve (FRED) and European Central Bank (ECB).
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Canvas Charting Core:</strong> Built on the open-source Apache 2.0{' '}
                <a
                  href="https://www.tradingview.com/lightweight-charts/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-blue)] underline inline-flex items-center"
                >
                  Lightweight Charts <ExternalLink className="w-3 h-3 ml-0.5 inline" />
                </a>{' '}
                library by TradingView, Inc. (self-hosted open source, no third-party widgets or iframes).
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Drawing Primitives:</strong> lightweight-charts-drawing (MIT License).
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">UI Stack:</strong> React 18, Zustand, Lucide Icons (MIT / ISC).
              </li>
            </ul>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] space-y-1 text-[11px]">
            <span className="font-bold text-[var(--text-primary)]">Market Data Disclaimer</span>
            <p className="text-[var(--text-muted)] text-[10px]">
              All prices, charts, and indicators are fetched dynamically from public APIs and provided strictly for informational and research use. Nothing on this site constitutes financial or investment advice.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-[var(--border-subtle)] text-[11px]">
            <a
              href="https://macrovyn.tanish.digital"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-green)] hover:underline flex items-center space-x-1"
            >
              <span>macrovyn.tanish.digital</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-[var(--text-muted)]">v1.1.0</span>
          </div>
        </div>
      </div>
    </div>
  );
};
