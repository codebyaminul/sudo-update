"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type TerminalTheme = "light" | "dark";

interface ThemeContextType {
  theme: TerminalTheme;
  setTheme: (theme: TerminalTheme) => void;
  scanlines: boolean;
  toggleScanlines: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
  scanlines: false,
  toggleScanlines: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<TerminalTheme>("light");

  useEffect(() => {
    const saved = localStorage.getItem("sudo_theme");
    // Migrate old terminal themes: anything that isn't "dark" becomes light.
    const initial: TerminalTheme = saved === "dark" ? "dark" : "light";
    setThemeState(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const setTheme = (newTheme: TerminalTheme) => {
    setThemeState(newTheme);
    localStorage.setItem("sudo_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  // Scanlines are gone in the minimal design; kept as a no-op for compatibility.
  const toggleScanlines = () => {};

  return (
    <ThemeContext.Provider value={{ theme, setTheme, scanlines: false, toggleScanlines }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
