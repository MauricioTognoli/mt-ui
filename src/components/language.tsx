"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { Languages } from "lucide-react";
import { spanish } from "./spanish";

type Language = "en" | "es";
const key = "mt-ui-language";
const LanguageContext = createContext<Language>("en");

function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "es" || saved === "en") return saved;
  } catch { /* Private browsing can disable storage. */ }
  return /^es(-|$)/i.test(navigator.languages?.[0] || navigator.language) ? "es" : "en";
}

function subscribe(update: () => void) {
  window.addEventListener("languagechange", update);
  window.addEventListener("mt-ui-language", update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener("languagechange", update);
    window.removeEventListener("mt-ui-language", update);
    window.removeEventListener("storage", update);
  };
}

const ChangeLanguage = createContext<(next: Language) => void>(() => {});
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const detected = useSyncExternalStore(subscribe, readLanguage, () => "en" as const);
  const [override, setOverride] = useState<Language>();
  const language = override ?? detected;
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function change(next: Language) {
    try {
      localStorage.setItem(key, next);
      window.dispatchEvent(new Event("mt-ui-language"));
    } catch { setOverride(next); }
  }
  return <ChangeLanguage.Provider value={change}>
    <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>
  </ChangeLanguage.Provider>;
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  function t(text: string) {
    return language === "es" && Object.hasOwn(spanish, text) ? spanish[text] : text;
  }
  return { language, t };
}

export function T({ children }: { children: string }) {
  return useLanguage().t(children);
}

export function LanguageSelect() {
  const { language, t } = useLanguage();
  const change = useContext(ChangeLanguage);
  return <label className="language">
    <Languages aria-hidden size={18}/>{language.toUpperCase()}
    <select aria-label={t("Language")} value={language} onChange={event => change(event.target.value as Language)}>
      <option lang="es" value="es">Español</option>
      <option lang="en" value="en">English</option>
    </select>
  </label>;
}
