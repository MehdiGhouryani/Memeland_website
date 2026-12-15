"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { translateAdminText } from "@/lib/i18n/admin-messages";

type AdminLocaleContextValue = {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
};

const AdminLocaleContext = createContext<AdminLocaleContextValue | null>(null);

export function AdminLocaleProvider({ initialLocale, children }: {
  initialLocale: SupportedLocale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);
  return (
    <AdminLocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </AdminLocaleContext.Provider>
  );
}

export function useAdminLocale(): AdminLocaleContextValue {
  const value = useContext(AdminLocaleContext);
  if (!value) throw new Error("Admin locale context is unavailable.");
  return value;
}

export function useAdminTranslator() {
  const { locale } = useAdminLocale();
  return { locale, t: (value: string) => translateAdminText(locale, value) };
}
