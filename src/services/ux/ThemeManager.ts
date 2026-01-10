import { useEffect, useState } from "react";
import { DarkTheme, LightTheme, ThemeColors } from "../../constants/theme";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeManager {
  currentTheme: ThemeColors;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  isDarkMode: boolean;
}

export const useThemeManager = (): ThemeManager => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [currentTheme, setCurrentTheme] = useState<ThemeColors>(LightTheme);

  // Determine system theme preference
  const getSystemTheme = (): "light" | "dark" => {
    // In a real implementation, this would use the actual system preference
    // For now, default to light
    return "light";
  };

  // Apply theme based on mode
  useEffect(() => {
    let theme: ThemeColors;

    switch (themeMode) {
      case "light":
        theme = LightTheme;
        break;
      case "dark":
        theme = DarkTheme;
        break;
      case "system":
      default:
        theme = getSystemTheme() === "dark" ? DarkTheme : LightTheme;
        break;
    }

    setCurrentTheme(theme);

    // Apply theme to document root (for web) or native styling
    applyThemeToApp(theme);
  }, [themeMode]);

  const applyThemeToApp = (theme: ThemeColors) => {
    // In a real React Native app, this would update the styling system
    // For now, we'll just log it
    console.log(`Applying theme: ${theme === DarkTheme ? "dark" : "light"}`);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    // Persist to storage
    localStorage?.setItem("themeMode", mode);
  };

  const toggleTheme = () => {
    const newMode = currentTheme === DarkTheme ? "light" : "dark";
    setThemeMode(newMode);
  };

  const isDarkMode = currentTheme === DarkTheme;

  // Load saved theme preference on mount
  useEffect(() => {
    const savedTheme = localStorage?.getItem("themeMode") as ThemeMode;
    if (savedTheme && ["light", "dark", "system"].includes(savedTheme)) {
      setThemeModeState(savedTheme);
    }
  }, []);

  return {
    currentTheme,
    themeMode,
    setThemeMode,
    toggleTheme,
    isDarkMode,
  };
};

// Accessibility utilities
export interface AccessibilitySettings {
  fontSize: "small" | "medium" | "large" | "extra-large";
  highContrast: boolean;
  reduceMotion: boolean;
  screenReader: boolean;
}

export const useAccessibilityManager = () => {
  const [settings, setSettings] = useState<AccessibilitySettings>({
    fontSize: "medium",
    highContrast: false,
    reduceMotion: false,
    screenReader: false,
  });

  const updateSetting = <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage?.setItem("accessibility", JSON.stringify(newSettings));
  };

  // Load saved accessibility settings
  useEffect(() => {
    const saved = localStorage?.getItem("accessibility");
    if (saved) {
      try {
        const parsedSettings = JSON.parse(saved);
        setSettings(parsedSettings);
      } catch (error) {
        console.error("Failed to parse accessibility settings:", error);
      }
    }
  }, []);

  return {
    settings,
    updateSetting,
    setFontSize: (size: AccessibilitySettings["fontSize"]) =>
      updateSetting("fontSize", size),
    setHighContrast: (enabled: boolean) =>
      updateSetting("highContrast", enabled),
    setReduceMotion: (enabled: boolean) =>
      updateSetting("reduceMotion", enabled),
    setScreenReader: (enabled: boolean) =>
      updateSetting("screenReader", enabled),
  };
};

// Responsive design utilities
export const useResponsiveDesign = () => {
  const [screenSize, setScreenSize] = useState({
    width: 0,
    height: 0,
    isSmall: false,
    isMedium: false,
    isLarge: false,
    isExtraLarge: false,
  });

  useEffect(() => {
    const updateScreenSize = () => {
      const width = window.innerWidth || 375; // Default mobile width
      const height = window.innerHeight || 667; // Default mobile height

      setScreenSize({
        width,
        height,
        isSmall: width < 768,
        isMedium: width >= 768 && width < 1024,
        isLarge: width >= 1024 && width < 1440,
        isExtraLarge: width >= 1440,
      });
    };

    updateScreenSize();
    window.addEventListener("resize", updateScreenSize);

    return () => window.removeEventListener("resize", updateScreenSize);
  }, []);

  return screenSize;
};

// Loading states management
export interface LoadingState {
  isLoading: boolean;
  message?: string;
  progress?: number;
}

export const useLoadingState = (): LoadingState & {
  setLoading: (loading: boolean, message?: string, progress?: number) => void;
} => {
  const [state, setState] = useState<LoadingState>({
    isLoading: false,
  });

  const setLoading = (
    isLoading: boolean,
    message?: string,
    progress?: number
  ) => {
    setState({
      isLoading,
      message,
      progress,
    });
  };

  return {
    ...state,
    setLoading,
  };
};

// Error handling utilities
export interface ErrorState {
  hasError: boolean;
  error?: Error | string;
  errorId?: string;
}

export const useErrorHandler = () => {
  const [errorState, setErrorState] = useState<ErrorState>({
    hasError: false,
  });

  const showError = (error: Error | string, errorId?: string) => {
    setErrorState({
      hasError: true,
      error,
      errorId,
    });
  };

  const clearError = () => {
    setErrorState({
      hasError: false,
    });
  };

  return {
    ...errorState,
    showError,
    clearError,
  };
};

// Success feedback utilities
export interface SuccessState {
  showSuccess: boolean;
  message?: string;
  duration?: number;
}

export const useSuccessFeedback = () => {
  const [successState, setSuccessState] = useState<SuccessState>({
    showSuccess: false,
  });

  const showSuccess = (message: string, duration: number = 3000) => {
    setSuccessState({
      showSuccess: true,
      message,
      duration,
    });

    // Auto-hide after duration
    setTimeout(() => {
      setSuccessState({
        showSuccess: false,
      });
    }, duration);
  };

  return {
    ...successState,
    showSuccess,
  };
};
