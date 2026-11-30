import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Location from "expo-location";
import { demoLocation } from "@/data/foods";
import type { Coordinates } from "@/types";

export function useLocationTracking() {
  const [location, setLocation] = useState<Coordinates>(demoLocation);
  const [permissionStatus, setPermissionStatus] = useState<string>("Belum diminta");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        if (Platform.OS === "web") {
          if (mounted) {
            setPermissionStatus("Lokasi demo");
            setLoading(false);
          }
          return;
        }

        const permission = await Location.requestForegroundPermissionsAsync();
        if (!mounted) return;
        setPermissionStatus(permission.status);
        if (permission.status !== "granted") {
          setLocation(demoLocation);
          setError("Izin lokasi ditolak. Menggunakan lokasi demo Malang.");
          setLoading(false);
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!mounted) return;
        setLocation(current.coords);
        setLoading(false);

        subscriptionRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 25,
            timeInterval: 5000,
          },
          (position) => {
            if (mounted) setLocation(position.coords);
          }
        );
      } catch (caught) {
        if (mounted) {
          setLocation(demoLocation);
          setError(
            caught instanceof Error
              ? caught.message
              : "Lokasi tidak tersedia. Menggunakan lokasi demo."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, []);

  return { location, permissionStatus, loading, error };
}
