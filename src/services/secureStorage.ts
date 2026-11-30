import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "zerowaste-session";

export async function saveSession(value: { role: string; userName: string }) {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(value));
}

export async function readSession() {
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  return value ? (JSON.parse(value) as { role: string; userName: string }) : null;
}

export async function clearSession() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
