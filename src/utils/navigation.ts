import { router } from "expo-router";
// Deep links and browser reloads can open a screen without a previous stack entry.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
