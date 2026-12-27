import { Monitor, MoonStar, Sun } from "lucide-react";

export const themeOptions = {
  light: {
    label: "Light",
    icon: Sun,
    description: "Keep the workspace light.",
  },
  dark: {
    label: "Dark",
    icon: MoonStar,
    description: "Keep the workspace dark.",
  },
  system: {
    label: "System",
    icon: Monitor,
    description: "Follow your device settings.",
  },
};
