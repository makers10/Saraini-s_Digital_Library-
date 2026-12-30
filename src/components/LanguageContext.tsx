"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type UiLang = "hi" | "en";

interface LanguageContextValue {
  uiLang: UiLang;
  setUiLang: (lang: UiLang) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  uiLang: "hi",
  setUiLang: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [uiLang, setUiLangState] = useState<UiLang>("hi");

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = window.localStorage.getItem("saraini_ui_lang");
      if (saved === "en" || saved === "hi") {
        setUiLangState(saved);
      }
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  const setUiLang = (lang: UiLang) => {
    setUiLangState(lang);
    window.localStorage.setItem("saraini_ui_lang", lang);
  };

  return (
    <LanguageContext.Provider value={{ uiLang, setUiLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useUiLang() {
  return useContext(LanguageContext);
}
