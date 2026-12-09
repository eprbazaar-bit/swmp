export interface SupportedLanguage {
  code: string;
  englishName: string;
  nativeName: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
}

/**
 * 23 Languages: English + all 22 Scheduled Languages of India
 * (Eighth Schedule of the Constitution of India).
 */
export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हिं', dir: 'ltr' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', shortLabel: 'বাং', dir: 'ltr' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', shortLabel: 'मरा', dir: 'ltr' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె', dir: 'ltr' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'த', dir: 'ltr' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', shortLabel: 'ગુ', dir: 'ltr' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', shortLabel: 'اردو', dir: 'rtl' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕ', dir: 'ltr' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', shortLabel: 'ଓ', dir: 'ltr' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'മ', dir: 'ltr' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', shortLabel: 'ਪੰ', dir: 'ltr' },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', shortLabel: 'অ', dir: 'ltr' },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', shortLabel: 'मै', dir: 'ltr' },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', shortLabel: 'ᱥᱟ', dir: 'ltr' },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', shortLabel: 'کٲ', dir: 'rtl' },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', shortLabel: 'ने', dir: 'ltr' },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', shortLabel: 'سن', dir: 'rtl' },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', shortLabel: 'डो', dir: 'ltr' },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', shortLabel: 'कों', dir: 'ltr' },
  { code: 'mni', englishName: 'Manipuri', nativeName: 'মৈতৈলোন্', shortLabel: 'মৈ', dir: 'ltr' },
  { code: 'brx', englishName: 'Bodo', nativeName: "बर'", shortLabel: "बर'", dir: 'ltr' },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', shortLabel: 'सं', dir: 'ltr' },
] as const;

export const DEFAULT_LANGUAGE_CODE = 'en';

export const LANGUAGE_BY_CODE: Record<string, SupportedLanguage> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang])
);

export function getLanguageByCode(code: string): SupportedLanguage {
  return LANGUAGE_BY_CODE[code] ?? SUPPORTED_LANGUAGES[0];
}
