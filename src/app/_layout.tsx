import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileViewport } from "@/components/MobileViewport";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { subscribeToBackendChanges } from "@/services/backend";
import { readLocalData } from "@/services/localCache";
import { readSession } from "@/services/secureStorage";
import { isSupabaseConfigured } from "@/services/supabase";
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
        if (isSupabaseConfigured) {
          await useAppStore.getState().hydrateFromBackend();
        } else if (cache) {
          useAppStore.setState({
            foods: cache.foods,
            activities: cache.activities,
            requests: cache.requests ?? [],
          });
        }
      } catch {
        const cache = await readLocalData().catch(() => null);
        if (mounted && cache) {
          useAppStore.setState({
            foods: cache.foods,
            activities: cache.activities,
            requests: cache.requests ?? [],
          });
        }
      }
    })();

    const unsubscribeRealtime = subscribeToBackendChanges(() => {
      void useAppStore.getState().hydrateFromBackend();
    });

    return () => {
      mounted = false;
      unsubscribeRealtime();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <MobileViewport>
        <OfflineIndicator />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#F5EED8" },
          }}
        />
      </MobileViewport>
    </SafeAreaProvider>
  );
}
