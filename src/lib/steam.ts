/**
 * Détection des amis Steam présents dans le même groupe (Steam Web API).
 *
 * Simples requêtes web vers api.steampowered.com : aucun contact avec le jeu.
 * Limites : seuls les amis Steam au profil public apparaissent, et le
 * « lobbysteamid » n'est publié que si le groupe est rejoignable.
 */
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

const BASE = "https://api.steampowered.com";
export const HD2_APP_ID = "553850";

export interface SteamPlayer {
  steamid: string;
  personaname: string;
  gameid?: string;
  lobbysteamid?: string;
}

export interface SteamDetection {
  me: SteamPlayer | null;
  /** Amis dans le même groupe que moi. */
  lobby: SteamPlayer[];
  /** Amis en train de jouer à Helldivers 2 (groupe inconnu). */
  playing: SteamPlayer[];
}

async function steamGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = `${BASE}${path}?${new URLSearchParams(params).toString()}`;
  const res = await tauriFetch(url, { method: "GET", connectTimeout: 10_000 });
  if (res.status === 401 || res.status === 403) {
    throw new Error(path.includes("GetFriendList") ? "Liste d'amis Steam privée ou SteamID incorrect" : "Clé API Steam refusée");
  }
  if (!res.ok) throw new Error(`Steam indisponible (HTTP ${res.status})`);
  return (await res.json()) as T;
}

export function isValidSteamId(id: string) {
  return /^7656\d{13}$/.test(id.trim());
}

export async function detectSteamSquad(apiKey: string, steamId: string): Promise<SteamDetection> {
  const key = apiKey.trim();
  const me = steamId.trim();
  const friends = await steamGet<{ friendslist?: { friends: { steamid: string }[] } }>("/ISteamUser/GetFriendList/v1/", {
    key,
    steamid: me,
    relationship: "friend",
  });
  const ids = [me, ...(friends.friendslist?.friends ?? []).map((f) => f.steamid)];

  // GetPlayerSummaries accepte 100 identifiants par appel.
  const players: SteamPlayer[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const r = await steamGet<{ response?: { players?: SteamPlayer[] } }>("/ISteamUser/GetPlayerSummaries/v2/", {
      key,
      steamids: chunk.join(","),
    });
    players.push(...(r.response?.players ?? []));
  }

  const self = players.find((p) => p.steamid === me) ?? null;
  const others = players.filter((p) => p.steamid !== me && p.gameid === HD2_APP_ID);
  const lobby = self?.lobbysteamid ? others.filter((p) => p.lobbysteamid === self.lobbysteamid) : [];
  return { me: self, lobby, playing: others.filter((p) => !lobby.includes(p)) };
}
