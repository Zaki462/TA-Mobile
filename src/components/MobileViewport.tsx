import type { ReactNode } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { usePathname } from "expo-router";
import { Colors } from "@/constants/colors";

const MOBILE_MAX_WIDTH = 430;

/**
 * Constrains web previews to a mobile-only viewport so the layout never stretches
 * into a desktop canvas, except for the web-only /admin portal.
 */
export function MobileViewport({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const pathname = usePathname();

  if (Platform.OS !== "web" || pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }

  const isWideViewport = width > MOBILE_MAX_WIDTH;

  return (
    <View style={styles.webBackdrop}>
      <View style={[styles.mobileShell, isWideViewport && styles.mobileShellFramed]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: "#24221D",
    alignItems: "center",
    justifyContent: "center",
  },
  mobileShell: {
    flex: 1,
    width: "100%",
    maxWidth: MOBILE_MAX_WIDTH,
    backgroundColor: Colors.background,
    overflow: "hidden",
  },
  mobileShellFramed: {
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: Colors.border,
  },
});
