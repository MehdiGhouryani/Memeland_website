import { cookies } from "next/headers";

export type ThemePreference = "dark" | "light";

export async function getThemePreference(): Promise<ThemePreference> {
  const cookieStore = await cookies();
  return cookieStore.get("memeland_theme")?.value === "light" ? "light" : "dark";
}
