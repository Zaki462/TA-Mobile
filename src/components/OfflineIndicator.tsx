import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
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
    <View style={styles.indicator}>
      <Text style={styles.text}>Mode offline - data terakhir tersedia</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    height: 34,
    backgroundColor: Colors.warning,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { color: Colors.surface, fontSize: 12, fontWeight: "800" },
});
