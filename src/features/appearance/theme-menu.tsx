import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuContent,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { themeOptions } from "@/features/appearance/theme-options";
import {
  themePreferences,
  useTheme,
  type ThemePreference,
} from "@/features/appearance/theme-store";

export function ThemeMenu() {
  const preference = useTheme((state) => state.preference);
  const setPreference = useTheme((state) => state.setPreference);
  const { icon: Icon, label } = themeOptions[preference];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="outline"
          aria-label={`Theme: ${label}`}
          className="size-11 px-0 sm:size-auto sm:min-h-9 sm:px-2.5"
        >
          <Icon aria-hidden="true" />
          <span className="hidden sm:inline">{label}</span>
          <ChevronDown
            className="hidden opacity-60 sm:block"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenuContent align="end">
        <DropdownMenu.RadioGroup
          aria-label="Color theme"
          value={preference}
          onValueChange={(value) => setPreference(value as ThemePreference)}
        >
          {themePreferences.map((value) => {
            const { icon: OptionIcon, label: optionLabel } =
              themeOptions[value];
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <OptionIcon aria-hidden="true" />
                {optionLabel}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenu.RadioGroup>
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
}
