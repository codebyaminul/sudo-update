"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type TerminalTheme = "light" | "dark";

interface ThemeContextType {
  theme: TerminalTheme;
  setTheme: (theme: TerminalTheme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<TerminalTheme>("light");

  useEffect(() => {
    const saved = localStorage.getItem("sudo_theme");
    // Migrate old terminal themes: anything that isn't "dark" becomes light.
    const initial: TerminalTheme = saved === "dark" ? "dark" : "light";
    // Must run after hydration (localStorage is browser-only), so setState in an effect is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setThemeState(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const setTheme = (newTheme: TerminalTheme) => {
    setThemeState(newTheme);
    localStorage.setItem("sudo_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
