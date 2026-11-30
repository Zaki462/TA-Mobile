import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect } from "react";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { readLocalData } from "@/services/localCache";
import { readSession } from "@/services/secureStorage";
import { useAppStore } from "@/stores/appStore";

export default function RootLayout() {
  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const [session, cache] = await Promise.all([readSession(), readLocalData()]);
        if (!mounted) return;
        if (session) {
          useAppStore.setState({
            isAuthenticated: true,
            userName: session.userName,
            role: session.role as "Donatur" | "Penerima" | "Kurir",
          });
        }
        if (cache) {
          useAppStore.setState({
            foods: cache.foods,
            activities: cache.activities,
          });
        }
      } catch {
        // Demo data remains available as the graceful fallback.
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <OfflineIndicator />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#F7F8F2" },
        }}
      />
    </SafeAreaProvider>
  );
}
