import { themeOptions } from "@/features/appearance/theme-options";
import { themePreferences, useTheme } from "@/features/appearance/theme-store";

export function AppearancePage() {
  const preference = useTheme((state) => state.preference);
  const setPreference = useTheme((state) => state.setPreference);

  return (
    <>
      <h1 className="page-title">Appearance</h1>
      <section
        aria-labelledby="appearance-heading"
        className="workspace-panel mt-7 rounded-xl border border-border bg-card p-5 shadow-panel sm:mt-9 sm:p-6"
      >
        <h2 id="appearance-heading" className="text-base font-semibold">
          Color theme
        </h2>
        <p
          id="theme-description"
          className="mt-1.5 text-sm text-muted-foreground"
        >
          Choose how the workspace looks on this browser.
        </p>
        <fieldset
          aria-labelledby="appearance-heading"
          aria-describedby="theme-description"
          className="mt-5 grid gap-3 lg:grid-cols-3"
        >
          {themePreferences.map((value) => {
            const { label, icon: Icon, description } = themeOptions[value];
            return (
              <label key={value} className="relative block cursor-pointer">
                <input
                  type="radio"
                  name="color-theme"
                  value={value}
                  checked={preference === value}
                  onChange={() => setPreference(value)}
                  className="peer sr-only"
                  aria-labelledby={`theme-${value}-label`}
                  aria-describedby={`theme-${value}-description`}
                />
                <span className="block h-full rounded-lg border border-border bg-background p-3 transition-colors duration-200 hover:border-muted-foreground peer-checked:border-brand peer-checked:bg-brand-subtle peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card">
                  <span
                    aria-hidden="true"
                    className={`theme-preview theme-preview-${value} mb-3 hidden h-20 rounded-md border border-border lg:block`}
                  >
                    <span />
                    <span />
                    <span />
                  </span>
                  <span
                    id={`theme-${value}-label`}
                    className="flex items-center gap-2 text-sm font-medium"
                  >
                    <Icon className="size-4 text-brand" aria-hidden="true" />
                    {label}
                  </span>
                  <span
                    id={`theme-${value}-description`}
                    className="mt-1 block text-xs leading-5 text-muted-foreground"
                  >
                    {description}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="absolute top-3.5 right-3 grid size-3.5 place-items-center rounded-full border border-muted-foreground bg-card peer-checked:border-brand peer-checked:after:size-1.5 peer-checked:after:rounded-full peer-checked:after:bg-brand lg:top-27"
                />
              </label>
            );
          })}
        </fieldset>
      </section>
    </>
  );
}
