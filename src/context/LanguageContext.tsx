import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_LANGUAGE_CODE,
  LANGUAGE_BY_CODE,
  SupportedLanguage,
  getLanguageByCode,
} from '../config/languages';

const LANG_STORAGE_KEY = 'swm_epr_bazaar_language_v1';
const CACHE_PREFIX = 'swm_epr_i18n_cache_v1_';
const MAX_LOCAL_CACHE_ENTRIES = 2500;
const BATCH_SIZE = 280;
const BATCH_MAX_CHARS = 45_000;
const MAX_CONCURRENCY = 1;

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'SVG',
  'TEXTAREA',
  'CANVAS',
  'IFRAME',
]);

const EXACT_SKIP_TOKENS = new Set([
  'CPCB',
  'SPCB',
  'ULB',
  'BWG',
  'SWM',
  'MRF',
  'RDF',
  'CBG',
  'SLF',
  'TPD',
  'MT',
  'EPR',
  'GST',
  'PAN',
  'PDF',
  'JPG',
  'PNG',
  'CSV',
  '2FA',
  'OTP',
  'ID',
  'URL',
  'ISO',
  'IFSC',
  'CIN',
  'INR',
  'SWM EPR BAZAAR',
  'EPR Bazaar | SWM',
  'ScrapLine.in',
]);

const URL_RE = /^https?:\/\/\S+$/i;
const DOMAIN_RE = /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s().-]{6,}$/;
const CODE_LIKE_RE = /^[A-Z0-9]+(?:[-_/][A-Z0-9]+)+$/;
const WHITESPACE_WRAP_RE = /^(\s*)([\s\S]*?)(\s*)$/;

function shouldSkipText(core: string): boolean {
  if (!core || core.length < 2) return true;
  if (!/[A-Za-z]/.test(core)) return true;
  if (EXACT_SKIP_TOKENS.has(core)) return true;
  if (URL_RE.test(core) || DOMAIN_RE.test(core) || EMAIL_RE.test(core) || PHONE_RE.test(core)) {
    return true;
  }
  if (CODE_LIKE_RE.test(core)) return true;
  return false;
}

function isInsideNoTranslate(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.getAttribute('data-no-translate') === 'true') return true;
    if (curr.getAttribute('translate') === 'no') return true;
    curr = curr.parentElement;
  }
  return false;
}

function loadLanguageCache(langCode: string): Map<string, string> {
  const map = new Map<string, string>();
  if (langCode === 'en') return map;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${langCode}`);
    if (!raw) return map;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.length > 0) {
          map.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupt localStorage entries
  }
  return map;
}

function saveLanguageCache(langCode: string, map: Map<string, string>): void {
  if (langCode === 'en') return;
  try {
    // Cap entries to keep storage compact
    if (map.size > MAX_LOCAL_CACHE_ENTRIES) {
      const excess = map.size - MAX_LOCAL_CACHE_ENTRIES;
      let removed = 0;
      for (const key of map.keys()) {
        map.delete(key);
        removed += 1;
        if (removed >= excess) break;
      }
    }
    const obj: Record<string, string> = {};
    map.forEach((v, k) => {
      obj[k] = v;
    });
    window.localStorage.setItem(`${CACHE_PREFIX}${langCode}`, JSON.stringify(obj));
  } catch {
    // Free space by clearing caches of other languages if storage is full
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(CACHE_PREFIX) && key !== `${CACHE_PREFIX}${langCode}`) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage quota errors
    }
  }
}

interface TextTarget {
  node: Text;
  leading: string;
  core: string;
  trailing: string;
  inViewport: boolean;
}

interface AttrTarget {
  element: Element;
  attr: 'placeholder' | 'title';
  core: string;
  inViewport: boolean;
}

interface LanguageContextValue {
  languageCode: string;
  currentLanguage: SupportedLanguage;
  setLanguage: (code: string) => void;
  isTranslating: boolean;
  translationError: string | null;
  retryTranslation: () => void;
  clearTranslationError: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  languageCode: DEFAULT_LANGUAGE_CODE,
  currentLanguage: getLanguageByCode(DEFAULT_LANGUAGE_CODE),
  setLanguage: () => {},
  isTranslating: false,
  translationError: null,
  retryTranslation: () => {},
  clearTranslationError: () => {},
});

function getInitialLanguageCode(): string {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && LANGUAGE_BY_CODE[saved]) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LANGUAGE_CODE;
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [languageCode, setLanguageCode] = useState<string>(getInitialLanguageCode);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const currentLanguage = useMemo(() => getLanguageByCode(languageCode), [languageCode]);

  // WeakMaps preserve original English strings per DOM node without mutating React tree structure
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const appliedTextMapRef = useRef<WeakMap<Text, { lang: string; value: string }>>(new WeakMap());

  const originalAttrMapRef = useRef<WeakMap<Element, Partial<Record<'placeholder' | 'title', string>>>>(
    new WeakMap()
  );
  const appliedAttrMapRef = useRef<
    WeakMap<Element, Partial<Record<'placeholder' | 'title', { lang: string; value: string }>>>
  >(new WeakMap());

  const originalDocTitleRef = useRef<string>(typeof document !== 'undefined' ? document.title : '');
  const appliedDocTitleRef = useRef<{ lang: string; value: string } | null>(null);

  const memoryCachesRef = useRef<Map<string, Map<string, string>>>(new Map());
  const observerRef = useRef<MutationObserver | null>(null);
  const isApplyingDomRef = useRef(false);
  const isFetchingRef = useRef(false);
  const pendingRescanRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const activeLangRef = useRef<string>(languageCode);
  activeLangRef.current = languageCode;

  const getCacheForLanguage = useCallback((langCode: string): Map<string, string> => {
    let cache = memoryCachesRef.current.get(langCode);
    if (!cache) {
      cache = loadLanguageCache(langCode);
      memoryCachesRef.current.set(langCode, cache);
    }
    return cache;
  }, []);

  const withDomWriteGuard = useCallback((fn: () => void) => {
    isApplyingDomRef.current = true;
    try {
      fn();
    } finally {
      observerRef.current?.takeRecords();
      isApplyingDomRef.current = false;
    }
  }, []);

  const collectTargets = useCallback((): {
    textTargets: TextTarget[];
    attrTargets: AttrTarget[];
  } => {
    const textTargets: TextTarget[] = [];
    const attrTargets: AttrTarget[] = [];
    const root = document.getElementById('root') || document.body;
    if (!root) return { textTargets, attrTargets };

    const viewportLimit = window.innerHeight * 1.45;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();
    while (currentNode) {
      const textNode = currentNode as Text;
      const parent = textNode.parentElement;
      if (parent && !isInsideNoTranslate(parent)) {
        const currentValue = textNode.nodeValue ?? '';
        const applied = appliedTextMapRef.current.get(textNode);

        // If node has not been translated yet OR React updated its text dynamically, capture fresh source
        if (!applied || currentValue !== applied.value) {
          originalTextMapRef.current.set(textNode, currentValue);
        }

        const sourceValue = originalTextMapRef.current.get(textNode) ?? currentValue;
        const match = sourceValue.match(WHITESPACE_WRAP_RE);
        if (match) {
          const [, leading, core, trailing] = match;
          if (!shouldSkipText(core)) {
            const rect = parent.getBoundingClientRect();
            const inViewport = rect.bottom > -120 && rect.top < viewportLimit;
            textTargets.push({ node: textNode, leading, core, trailing, inViewport });
          }
        }
      }
      currentNode = walker.nextNode();
    }

    const attrElements = root.querySelectorAll('input[placeholder], textarea[placeholder], [title]');
    attrElements.forEach((el) => {
      if (isInsideNoTranslate(el)) return;
      const rect = el.getBoundingClientRect();
      const inViewport = rect.bottom > -120 && rect.top < viewportLimit;

      (['placeholder', 'title'] as const).forEach((attr) => {
        const val = el.getAttribute(attr);
        if (!val) return;
        const origBag = originalAttrMapRef.current.get(el) || {};
        const appliedBag = appliedAttrMapRef.current.get(el) || {};

        if (!appliedBag[attr] || val !== appliedBag[attr]?.value) {
          origBag[attr] = val;
          originalAttrMapRef.current.set(el, origBag);
        }

        const sourceVal = (origBag[attr] ?? val).trim();
        if (!shouldSkipText(sourceVal)) {
          attrTargets.push({ element: el, attr, core: sourceVal, inViewport });
        }
      });
    });

    return { textTargets, attrTargets };
  }, []);

  const restoreEnglishDom = useCallback(() => {
    const root = document.getElementById('root') || document.body;
    if (!root) return;

    withDomWriteGuard(() => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let currentNode = walker.nextNode();
      while (currentNode) {
        const textNode = currentNode as Text;
        const orig = originalTextMapRef.current.get(textNode);
        if (orig !== undefined && textNode.nodeValue !== orig) {
          textNode.nodeValue = orig;
        }
        appliedTextMapRef.current.delete(textNode);
        currentNode = walker.nextNode();
      }

      const attrElements = root.querySelectorAll('input[placeholder], textarea[placeholder], [title]');
      attrElements.forEach((el) => {
        const origBag = originalAttrMapRef.current.get(el);
        if (origBag) {
          (['placeholder', 'title'] as const).forEach((attr) => {
            if (origBag[attr] !== undefined && el.getAttribute(attr) !== origBag[attr]) {
              el.setAttribute(attr, origBag[attr]!);
            }
          });
        }
        appliedAttrMapRef.current.delete(el);
      });

      if (originalDocTitleRef.current && document.title !== originalDocTitleRef.current) {
        document.title = originalDocTitleRef.current;
      }
      appliedDocTitleRef.current = null;
    });
  }, [withDomWriteGuard]);

  const applyTranslationsToTargets = useCallback(
    (
      langCode: string,
      cache: Map<string, string>,
      textTargets: TextTarget[],
      attrTargets: AttrTarget[]
    ) => {
      withDomWriteGuard(() => {
        for (const t of textTargets) {
          if (!t.node.isConnected) continue;
          const translated = cache.get(t.core);
          if (!translated) continue;
          const nextValue = `${t.leading}${translated}${t.trailing}`;
          if (t.node.nodeValue !== nextValue) {
            t.node.nodeValue = nextValue;
          }
          appliedTextMapRef.current.set(t.node, { lang: langCode, value: nextValue });
        }

        for (const a of attrTargets) {
          if (!a.element.isConnected) continue;
          const translated = cache.get(a.core);
          if (!translated) continue;
          if (a.element.getAttribute(a.attr) !== translated) {
            a.element.setAttribute(a.attr, translated);
          }
          const appliedBag = appliedAttrMapRef.current.get(a.element) || {};
          appliedBag[a.attr] = { lang: langCode, value: translated };
          appliedAttrMapRef.current.set(a.element, appliedBag);
        }

        // Update document.title if cached
        const currentTitle = document.title;
        if (
          !appliedDocTitleRef.current ||
          currentTitle !== appliedDocTitleRef.current.value
        ) {
          originalDocTitleRef.current = currentTitle;
        }
        const origTitle = originalDocTitleRef.current.trim();
        const translatedTitle = cache.get(origTitle);
        if (translatedTitle && document.title !== translatedTitle) {
          document.title = translatedTitle;
          appliedDocTitleRef.current = { lang: langCode, value: translatedTitle };
        }
      });
    },
    [withDomWriteGuard]
  );

  const runPageTranslation = useCallback(
    async (targetLangCode: string) => {
      generationRef.current += 1;
      const myGen = generationRef.current;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (targetLangCode === 'en') {
        isFetchingRef.current = false;
        pendingRescanRef.current = false;
        restoreEnglishDom();
        setIsTranslating(false);
        setTranslationError(null);
        return;
      }

      const cache = getCacheForLanguage(targetLangCode);
      const { textTargets, attrTargets } = collectTargets();

      // Apply everything already in cache immediately (zero latency)
      applyTranslationsToTargets(targetLangCode, cache, textTargets, attrTargets);

      // Collect missing strings prioritizing visible viewport content first
      const inViewMissing = new Set<string>();
      const belowFoldMissing = new Set<string>();

      // Include page title in viewport priority batch
      const currentTitle = document.title;
      if (!appliedDocTitleRef.current || currentTitle !== appliedDocTitleRef.current.value) {
        originalDocTitleRef.current = currentTitle;
      }
      const origTitle = originalDocTitleRef.current.trim();
      if (!shouldSkipText(origTitle) && !cache.has(origTitle)) {
        inViewMissing.add(origTitle);
      }

      for (const t of textTargets) {
        if (!cache.has(t.core)) {
          if (t.inViewport) {
            inViewMissing.add(t.core);
          } else {
            belowFoldMissing.add(t.core);
          }
        }
      }

      for (const a of attrTargets) {
        if (!cache.has(a.core)) {
          if (a.inViewport) {
            inViewMissing.add(a.core);
          } else {
            belowFoldMissing.add(a.core);
          }
        }
      }

      // Deduplicate across sets while keeping viewport items first
      const orderedMissing: string[] = [...inViewMissing];
      belowFoldMissing.forEach((s) => {
        if (!inViewMissing.has(s)) {
          orderedMissing.push(s);
        }
      });

      if (orderedMissing.length === 0) {
        isFetchingRef.current = false;
        setIsTranslating(false);
        setTranslationError(null);
        return;
      }

      isFetchingRef.current = true;
      pendingRescanRef.current = false;
      setIsTranslating(true);
      setTranslationError(null);

      // Split into large single-page batches (bounded by both item count and total characters)
      const batches: string[][] = [];
      let currentBatch: string[] = [];
      let currentChars = 0;

      for (const text of orderedMissing) {
        if (
          currentBatch.length >= BATCH_SIZE ||
          (currentBatch.length > 0 && currentChars + text.length > BATCH_MAX_CHARS)
        ) {
          batches.push(currentBatch);
          currentBatch = [];
          currentChars = 0;
        }
        currentBatch.push(text);
        currentChars += text.length;
      }
      if (currentBatch.length > 0) {
        batches.push(currentBatch);
      }

      let batchCursor = 0;
      let hadError: string | null = null;
      let rateLimited = false;
      let updatedCacheCount = 0;

      const processNextBatch = async (): Promise<void> => {
        while (batchCursor < batches.length && !rateLimited) {
          if (generationRef.current !== myGen || controller.signal.aborted) return;
          const idx = batchCursor;
          batchCursor += 1;
          const chunk = batches[idx];

          try {
            const resp = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                targetLanguage: targetLangCode,
                texts: chunk,
              }),
              signal: controller.signal,
            });

            if (!resp.ok) {
              const errData = (await resp.json().catch(() => ({}))) as { error?: string };
              hadError =
                errData.error || 'Unable to translate some text right now. Please try again.';
              if (resp.status === 429) {
                rateLimited = true;
                break;
              }
              continue;
            }

            const contentType = resp.headers.get('content-type') || '';
            if (!contentType.includes('application/json')) {
              hadError =
                'Live translation requires the Node.js server API (/api/translate) to be running.';
              break;
            }

            const data = (await resp.json()) as {
              translations?: Record<string, string>;
            };

            if (generationRef.current !== myGen || controller.signal.aborted) return;

            const translations = data.translations || {};
            for (const [orig, translated] of Object.entries(translations)) {
              if (typeof translated === 'string' && translated.trim().length > 0) {
                cache.set(orig, translated.trim());
                updatedCacheCount += 1;
              }
            }

            // Re-collect live targets so newly mounted nodes also receive translations immediately
            const freshTargets = collectTargets();
            applyTranslationsToTargets(
              targetLangCode,
              cache,
              freshTargets.textTargets,
              freshTargets.attrTargets
            );
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
              return;
            }
            hadError = 'Connection interrupted while translating. Click retry to finish.';
          }
        }
      };

      const workerCount = Math.min(MAX_CONCURRENCY, batches.length);
      await Promise.all(Array.from({ length: workerCount }, () => processNextBatch()));

      if (generationRef.current !== myGen) return;

      isFetchingRef.current = false;

      if (updatedCacheCount > 0) {
        saveLanguageCache(targetLangCode, cache);
      }

      setIsTranslating(false);
      setTranslationError(hadError);

      // If new DOM content appeared while this fetch was running, do one clean follow-up pass
      if (pendingRescanRef.current && !rateLimited && activeLangRef.current === targetLangCode) {
        pendingRescanRef.current = false;
        window.setTimeout(() => {
          if (activeLangRef.current === targetLangCode && !isFetchingRef.current) {
            void runPageTranslation(targetLangCode);
          }
        }, 300);
      }
    },
    [applyTranslationsToTargets, collectTargets, getCacheForLanguage, restoreEnglishDom]
  );

  // Sync <html lang> and <html dir> + trigger full-page translation whenever language changes
  useEffect(() => {
    const langInfo = getLanguageByCode(languageCode);
    document.documentElement.lang = langInfo.code;
    document.documentElement.dir = langInfo.dir;

    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, langInfo.code);
    } catch {
      // Ignore storage write errors
    }

    // Wait a micro-frame so React paints before scanning DOM
    const timer = window.setTimeout(() => {
      void runPageTranslation(langInfo.code);
    }, 40);

    return () => {
      window.clearTimeout(timer);
    };
  }, [languageCode, retryTick, runPageTranslation]);

  // Observe dynamic DOM changes (route navigation, modal popups, tab switches, FAQs, Firestore loads)
  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    if (!root) return;

    const observer = new MutationObserver((mutations) => {
      if (isApplyingDomRef.current) return;
      if (activeLangRef.current === 'en') return;

      let hasRelevantChange = false;
      for (const m of mutations) {
        const targetEl =
          m.target instanceof Element ? m.target : m.target.parentElement;
        if (targetEl && isInsideNoTranslate(targetEl)) {
          continue;
        }
        hasRelevantChange = true;
        break;
      }

      if (!hasRelevantChange) return;

      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        if (activeLangRef.current === 'en') return;
        if (isFetchingRef.current) {
          pendingRescanRef.current = true;
          return;
        }
        void runPageTranslation(activeLangRef.current);
      }, 500);
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    observerRef.current = observer;

    return () => {
      observer.disconnect();
      observerRef.current = null;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      abortRef.current?.abort();
    };
  }, [runPageTranslation]);

  const setLanguage = useCallback((code: string) => {
    const valid = LANGUAGE_BY_CODE[code] ? code : DEFAULT_LANGUAGE_CODE;
    setTranslationError(null);
    setLanguageCode(valid);
  }, []);

  const retryTranslation = useCallback(() => {
    setTranslationError(null);
    setRetryTick((t) => t + 1);
  }, []);

  const clearTranslationError = useCallback(() => {
    setTranslationError(null);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      languageCode,
      currentLanguage,
      setLanguage,
      isTranslating,
      translationError,
      retryTranslation,
      clearTranslationError,
    }),
    [
      languageCode,
      currentLanguage,
      setLanguage,
      isTranslating,
      translationError,
      retryTranslation,
      clearTranslationError,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
