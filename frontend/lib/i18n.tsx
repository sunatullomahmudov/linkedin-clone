"use client";

import { useEffect, useSyncExternalStore } from "react";
import translations from "./translations.json";

export type Locale = "en" | "ru" | "tg";
const dictionary = translations as Record<string, readonly string[]>;
const storageKey = "linkedin-locale";
const eventName = "linkedin-locale-change";
const languages: Record<Locale, string> = { en: "English", ru: "Русский", tg: "Тоҷикӣ" };

function getLocale(): Locale {
  try {
    const value = localStorage.getItem(storageKey);
    return value === "ru" || value === "tg" ? value : "en";
  } catch { return "en"; }
}
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", callback);
  };
}
function setLocale(locale: Locale) {
  localStorage.setItem(storageKey, locale);
  window.dispatchEvent(new Event(eventName));
}

export function translate(locale: Locale, value: string): string {
  if (locale === "en") return value;
  const key = value.trim();
  const translated = dictionary[key]?.[locale === "ru" ? 0 : 1];
  return translated === undefined ? value : value.replace(key, translated);
}

export function useI18n() {
  const locale = useSyncExternalStore(subscribe, getLocale, () => "en" as Locale);
  return { locale, setLocale, t: (text: string | null | undefined) => translate(locale, text ?? "") };
}

export function LocaleDocument() {
  const { locale } = useI18n();
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return null;
}

export function T({ text }: { text: string }) {
  const { t } = useI18n();
  return t(text);
}

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  return <label className="flex min-w-0 items-center gap-2 text-sm font-medium">
    <span className="sr-only">{t("Language")}</span>
    <select aria-label={t("Language")} value={locale} onChange={e => setLocale(e.target.value as Locale)}
      className="max-w-full rounded-lg border border-[#E2E6EC] bg-white px-2 py-1.5 text-sm text-[#191C21]">
      {(Object.keys(languages) as Locale[]).map(code => <option key={code} value={code} lang={code}>{languages[code]}</option>)}
    </select>
  </label>;
}
