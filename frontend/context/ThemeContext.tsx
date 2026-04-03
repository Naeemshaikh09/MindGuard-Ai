"use client";
// Item 11: Dark mode — reads from user settings.darkMode
import { createContext, useContext, useEffect, useState } from "react";
import { getStoredUser } from "@/lib/storage";

type ThemeContextType = {
  isDark: boolean;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextType>({ isDark: false, toggle: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Load from user settings or localStorage
    const user = getStoredUser();
    const saved = user?.settings?.darkMode ?? localStorage.getItem("theme") === "dark";
    setIsDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  const toggle = () => {
    setIsDark(prev => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("theme", next ? "dark" : "light");
      // Persist to backend if logged in
      import("@/lib/api").then(({ default: api }) => {
        api.put("/auth/profile", { settings: { darkMode: next } }).catch(() => {});
      });
      return next;
    });
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
