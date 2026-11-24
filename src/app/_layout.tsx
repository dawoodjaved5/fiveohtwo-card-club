import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Text, View } from "react-native";
import type { ErrorBoundaryProps } from "expo-router";
import { Button, ui } from "../components/ui";
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={[ui.safe, { justifyContent: "center", padding: 24, gap: 20 }]}>
      <Text style={ui.title}>Let’s reset the table.</Text>
      <Text style={ui.body}>
        Something interrupted the app. Your saved solo table is kept on this
        device.
      </Text>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#071C18" },
          animation: "fade",
        }}
      />
    </SafeAreaProvider>
  );
}
