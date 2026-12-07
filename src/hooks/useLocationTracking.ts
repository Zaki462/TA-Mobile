import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Location from "expo-location";
import { demoLocation } from "@/data/foods";
import { useAppStore } from "@/stores/appStore";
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
            setPermissionStatus("Lokasi default");
            setLoading(false);
          }
          return;
        }

        const permission = await Location.requestForegroundPermissionsAsync();
        if (!mounted) return;
        setPermissionStatus(permission.status);
        if (permission.status !== "granted") {
          setLocation(demoLocation);
          setError("Izin lokasi ditolak. Menggunakan lokasi default Malang.");
          setLoading(false);
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (!mounted) return;
        setLocation(current.coords);
        useAppStore.getState().setLocation(current.coords);
        setLoading(false);

        subscriptionRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 25,
            timeInterval: 5000,
          },
          (position) => {
            if (mounted) {
              setLocation(position.coords);
              useAppStore.getState().setLocation(position.coords);
            }
          }
        );
      } catch (caught) {
        if (mounted) {
          setLocation(demoLocation);
          setError(
            caught instanceof Error
              ? caught.message
              : "Lokasi tidak tersedia. Menggunakan lokasi default Malang."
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
