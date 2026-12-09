import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Languages,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../config/languages';
import { useLanguage } from '../context/LanguageContext';

export const LanguageSelector: React.FC = () => {
  const {
    languageCode,
    currentLanguage,
    setLanguage,
    isTranslating,
    translationError,
    retryTranslation,
    clearTranslationError,
  } = useLanguage();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (lang) =>
        lang.englishName.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [query]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  const handleSelect = (code: string) => {
    setLanguage(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <div
        ref={containerRef}
        data-no-translate="true"
        dir="ltr"
        className="relative inline-flex items-center shrink-0"
      >
        {/* Highlighted 23-Language Trigger Button right beside the Logo */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`Select website language. Current language: ${currentLanguage.englishName}`}
          className={`group inline-flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-2 sm:px-2.5 rounded-lg border-[1.5px] transition-all duration-150 cursor-pointer select-none whitespace-nowrap ${
            open
              ? 'bg-emerald-100/95 border-emerald-600 ring-3 ring-emerald-500/25 shadow-md'
              : 'bg-gradient-to-r from-emerald-50 via-white to-emerald-50/90 border-emerald-500/85 ring-2 ring-emerald-500/15 hover:ring-emerald-500/35 hover:border-emerald-600 shadow-[0_2px_10px_-2px_rgba(5,150,105,0.28)]'
          }`}
        >
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-600 text-white shrink-0 shadow-xs">
            {isTranslating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>

          <span className="text-[12px] sm:text-[12.5px] font-bold text-[#0B1F3A] max-w-[64px] sm:max-w-[92px] truncate leading-none">
            {currentLanguage.nativeName}
          </span>

          <span
            className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#0B1F3A] text-emerald-300 text-[10px] font-bold tracking-wide leading-none"
            title="23 Languages Supported"
          >
            23
          </span>

          <ChevronDown
            className={`w-3.5 h-3.5 text-emerald-700 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {/* Dropdown Panel */}
        {open && (
          <>
            {/* Mobile subtle backdrop */}
            <div
              aria-hidden="true"
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 top-14 bg-[#061326]/45 backdrop-blur-[1px] z-40"
            />

            <div
              role="dialog"
              aria-label="Choose website language"
              className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-[540px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl border border-[#0B1F3A]/15 shadow-2xl z-50 overflow-hidden"
            >
              {/* Navy Header */}
              <div className="bg-[#0B1F3A] text-white px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 shrink-0">
                    <Languages className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white truncate">
                        Select Website Language
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold shrink-0">
                        23 Languages
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 truncate">
                      Full website content adapts to your selected language
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {languageCode !== 'en' && (
                    <button
                      type="button"
                      onClick={() => handleSelect('en')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-emerald-300 transition-colors"
                      title="Switch back to English"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>English</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close language selector"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search Input */}
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-[#0B1F3A]/8">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search language (Hindi, বাংলা, தமிழ், తెలుగు, मराठी...)"
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-[#0B1F3A]/15 rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* 23 Languages Grid */}
              <div className="p-3 max-h-[58vh] sm:max-h-[360px] overflow-y-auto">
                {filteredLanguages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No matching language found for &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {filteredLanguages.map((lang) => {
                      const active = lang.code === languageCode;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handleSelect(lang.code)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                            active
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-white border-[#0B1F3A]/10 text-[#0B1F3A] hover:bg-emerald-50 hover:border-emerald-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-[13.5px] font-bold leading-tight truncate ${
                                active ? 'text-white' : 'text-[#0B1F3A]'
                              }`}
                            >
                              {lang.nativeName}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 truncate ${
                                active ? 'text-emerald-100' : 'text-slate-500'
                              }`}
                            >
                              {lang.englishName}
                            </div>
                          </div>
                          {active && (
                            <Check className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer Status Strip */}
              <div className="px-4 py-2.5 bg-[#F7FAF9] border-t border-[#0B1F3A]/8 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="truncate">
                  Active:{' '}
                  <strong className="text-[#0B1F3A]">
                    {currentLanguage.nativeName} ({currentLanguage.englishName})
                  </strong>
                </span>
                <span className="text-emerald-700 font-semibold shrink-0">
                  English + 22 Indian Languages
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Floating Translation Status / Error Pill (non-intrusive, disappears automatically) */}
      {(isTranslating || translationError) && (
        <div
          data-no-translate="true"
          dir="ltr"
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 max-w-xs sm:max-w-sm"
        >
          {isTranslating ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0B1F3A] text-white border border-emerald-400/35 shadow-xl text-xs font-medium">
              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
              <span className="truncate">
                Translating page to <strong>{currentLanguage.nativeName}</strong>...
              </span>
            </div>
          ) : translationError ? (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0B1F3A] text-white border border-amber-400/40 shadow-xl text-xs">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-slate-100 leading-snug">{translationError}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={retryTranslation}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearTranslationError}
                    className="px-2 py-1 text-slate-300 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
};
