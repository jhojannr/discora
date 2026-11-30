/// <reference lib="webworker" />

type SyncResult =
  | { type: "success" }
  | { type: "error"; status: number; message: string };

let timer: ReturnType<typeof setInterval> | undefined;
let running = false;
let pausedUntil = 0;

const sync = async () => {
  if (running || Date.now() < pausedUntil) return;
  running = true;

  try {
    const response = await fetch("/api/discogs/me/import", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;
      const result: SyncResult = {
        type: "error",
        status: response.status,
        message: payload?.message || "No se pudo sincronizar con Discogs."
      };
      // Discogs applies rate limits; leave a longer cooldown after 429 responses.
      pausedUntil = Date.now() + (response.status === 429 ? 15 : 5) * 60_000;
      postMessage(result);
      return;
    }

    // Enriquecer un lote incremental fuera del hilo principal.
    const detailsResponse = await fetch("/api/discogs/me/sync-details", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });
    if (!detailsResponse.ok) {
      const payload = (await detailsResponse.json().catch(() => null)) as {
        message?: string;
      } | null;
      pausedUntil =
        Date.now() + (detailsResponse.status === 429 ? 15 : 5) * 60_000;
      postMessage({
        type: "error",
        status: detailsResponse.status,
        message:
          payload?.message ||
          "No se pudieron actualizar los detalles de Discogs."
      } satisfies SyncResult);
      return;
    }

    // The backend caches Discogs' official collection value for six hours and
    // stores at most a daily/changed valuation point, so this does not call Discogs
    // on every five-minute worker cycle.
    await fetch("/api/discogs/me/value", {
      method: "GET",
      credentials: "include"
    }).catch(() => undefined);

    postMessage({ type: "success" } satisfies SyncResult);
  } catch {
    pausedUntil = Date.now() + 5 * 60_000;
    postMessage({
      type: "error",
      status: 0,
      message: "No se pudo conectar con Discogs."
    } satisfies SyncResult);
  } finally {
    running = false;
  }
};

self.addEventListener(
  "message",
  (event: MessageEvent<{ type: "start" | "stop" }>) => {
    if (event.data?.type === "start" && !timer) {
      // Preserve the existing cadence: automatic sync starts after five minutes.
      timer = setInterval(() => void sync(), 5 * 60_000);
    }

    if (event.data?.type === "stop" && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  }
);

export {};
