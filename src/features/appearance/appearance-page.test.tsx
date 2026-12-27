import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { AppearancePage } from "@/features/appearance/appearance-page";
import { useTheme } from "@/features/appearance/theme-store";

it("selects the theme through the accessible appearance controls", async () => {
  useTheme.setState({ preference: "system" });
  const user = userEvent.setup();
  render(<AppearancePage />);

  expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
  await user.click(screen.getByRole("radio", { name: "Dark" }));
  expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
  expect(useTheme.getState().preference).toBe("dark");
});
