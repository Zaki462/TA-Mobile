import { Platform } from "react-native";
import { Redirect, Slot } from "expo-router";

/**
 * Portal /admin hanya dapat diakses melalui browser web.
 * Pada perangkat native iOS/Android, pengguna langsung diarahkan kembali ke aplikasi utama.
 */
export default function AdminLayout() {
  if (Platform.OS !== "web") {
    return <Redirect href="/" />;
  }

  return <Slot />;
}
