import { httpClient } from "../../HttpClient";
export async function startDiscogsLogin(): Promise<void> {
  const { data } = await httpClient.get<{ authorizationUrl: string }>(
    "/discogs/oauth/start"
  );
  window.location.assign(data.authorizationUrl);
}
