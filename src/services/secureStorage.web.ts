const SESSION_KEY = "zerowaste-session";

type Session = { role: string; userName: string };

export async function saveSession(value: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(value));
}

export async function readSession() {
  const value = localStorage.getItem(SESSION_KEY);
  return value ? (JSON.parse(value) as Session) : null;
}

export async function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
