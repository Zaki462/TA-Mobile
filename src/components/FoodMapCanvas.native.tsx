import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import type { FoodMapCanvasProps } from "@/components/FoodMapCanvas";
import { Colors } from "@/constants/colors";

export default function FoodMapCanvas({
  center,
  markers,
  showsUserLocation,
  onSelect,
}: FoodMapCanvasProps) {
  return (
    <MapView
      style={{ flex: 1 }}
      provider={PROVIDER_DEFAULT}
      initialRegion={{
        ...center,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      }}
      showsUserLocation={showsUserLocation}
    >
      {markers.map((food) => (
        <Marker
          key={food.id}
          coordinate={food.coordinates}
          title={food.name}
          description={`${food.portions} porsi`}
          pinColor={food.selected ? Colors.amber : Colors.primary}
          onPress={() => onSelect(food.id)}
        />
      ))}
    </MapView>
  );
}
