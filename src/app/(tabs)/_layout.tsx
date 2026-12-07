import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Clock, Home, MapPin, Search, User } from "lucide-react-native";
import { Colors } from "@/constants/colors";

function TabIcon({
  icon: Icon,
  focused,
}: {
  icon: typeof Home;
  focused: boolean;
}) {
  return (
    <View accessible={false} style={[styles.iconBox, focused && styles.iconBoxFocused]}>
      <Icon
        size={19}
        color={focused ? Colors.text : Colors.textSecondary}
        strokeWidth={focused ? 2.5 : 2}
      />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.text,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: [
          styles.tabBar,
          { height: 64 + bottomInset, paddingBottom: bottomInset },
        ],
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Beranda",
          tabBarAccessibilityLabel: "Beranda",
          tabBarIcon: ({ focused }) => <TabIcon icon={Home} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Cari",
          tabBarAccessibilityLabel: "Cari donasi",
          tabBarIcon: ({ focused }) => <TabIcon icon={Search} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Peta",
          tabBarAccessibilityLabel: "Peta donasi",
          tabBarIcon: ({ focused }) => <TabIcon icon={MapPin} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Aktivitas",
          tabBarAccessibilityLabel: "Aktivitas",
          tabBarIcon: ({ focused }) => <TabIcon icon={Clock} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarAccessibilityLabel: "Profil",
          tabBarIcon: ({ focused }) => <TabIcon icon={User} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 8,
    backgroundColor: Colors.surface,
    borderTopColor: Colors.text,
    borderTopWidth: 2,
  },
  item: { minHeight: 52 },
  label: { fontSize: 10, fontWeight: "800", marginTop: 2 },
  iconBox: {
    width: 38,
    height: 30,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxFocused: {
    borderColor: Colors.text,
    backgroundColor: Colors.secondary,
  },
});
