import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { WifiOff } from "lucide-react-native";
import { Colors } from "@/constants/colors";

export function OfflineIndicator() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(state.isConnected === false);
    });
    return unsubscribe;
  }, []);

  if (!offline) return null;
  return (
    <View style={styles.indicator} accessibilityRole="alert">
      <WifiOff size={15} color={Colors.text} strokeWidth={2.5} />
      <Text style={styles.text}>Mode offline: data terakhir tersedia</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderBottomWidth: 2,
    borderBottomColor: Colors.text,
    backgroundColor: Colors.warning,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  text: { color: Colors.text, fontSize: 12, fontWeight: "900", textAlign: "center" },
});
