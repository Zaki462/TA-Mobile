import { Subject } from "rxjs";

export type RealtimeEvent =
  | { type: "request"; foodId: string; title: string }
  | { type: "approved"; foodId: string; title: string }
  | { type: "pickup"; foodId: string; title: string }
  | { type: "delivery"; foodId: string; title: string };

export const realtimeEvents$ = new Subject<RealtimeEvent>();
