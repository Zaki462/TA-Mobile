import { StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { Colors } from "@/constants/colors";
import type { LocationPickerMapProps } from "@/components/LocationPickerMap";

export default function LocationPickerMap({ value, onChange }: LocationPickerMapProps) {
  return (
    <View style={styles.wrap}>
      <MapView
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        region={{
          latitude: value.latitude,
          longitude: value.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
        showsUserLocation
        onPress={(event) => onChange(event.nativeEvent.coordinate)}
      >
        <Marker
          coordinate={value}
          draggable
          pinColor={Colors.amber}
          onDragEnd={(event) => onChange(event.nativeEvent.coordinate)}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 210,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.text,
    overflow: "hidden",
    backgroundColor: Colors.surface,
  },
  map: { flex: 1 },
});
