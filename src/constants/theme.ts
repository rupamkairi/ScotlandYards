export interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  shadow: string;
}

export const LightTheme: ThemeColors = {
  primary: "#007AFF",
  secondary: "#5856D6",
  background: "#FFFFFF",
  surface: "#F5F5F5",
  text: "#000000",
  textSecondary: "#666666",
  border: "#E0E0E0",
  success: "#34C759",
  warning: "#FF9500",
  error: "#FF3B30",
  shadow: "rgba(0, 0, 0, 0.1)",
};

export const DarkTheme: ThemeColors = {
  primary: "#0A84FF",
  secondary: "#5E5CE6",
  background: "#000000",
  surface: "#1C1C1E",
  text: "#FFFFFF",
  textSecondary: "#999999",
  border: "#38383A",
  success: "#30D158",
  warning: "#FF9F0A",
  error: "#FF453A",
  shadow: "rgba(255, 255, 255, 0.1)",
};

export type Theme = "light" | "dark";

// Typography
export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: "bold" as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: "bold" as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: "600" as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: "normal" as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    fontWeight: "normal" as const,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
    fontWeight: "normal" as const,
    lineHeight: 16,
  },
};

// Spacing
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Border radius
export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

// Breakpoints for responsive design
export const Breakpoints = {
  sm: 768, // Tablet and below
  md: 1024, // Small desktop
  lg: 1440, // Large desktop
  xl: 1920, // Extra large desktop
};

// Animation durations
export const Animation = {
  fast: 150,
  normal: 300,
  slow: 500,
};

// Z-index values
export const ZIndex = {
  modal: 1000,
  popover: 900,
  dropdown: 800,
  sticky: 700,
  header: 600,
  default: 1,
};
