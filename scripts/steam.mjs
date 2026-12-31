import { readFileSync, writeFileSync } from "node:fs";
import { gamesData } from "../src/data/games.ts";
import { steamId } from "../src/utils/steam.ts";

const key = process.env.STEAM_API_KEY;
const account = process.env.STEAM_ID || "2380750870";
const file = new URL("../src/data/steam.json", import.meta.url);

async function request(path, params) {
	const url = new URL(path, "https://api.steampowered.com/");
	url.search = new URLSearchParams({ key, ...params });
	const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error" });
	if (!response.ok) throw Error();
	return (await response.json()).response;
}

async function sync() {
	const steamid = /^\d{17}$/.test(account) ? account :
		(await request("ISteamUser/ResolveVanityURL/v1/", { vanityurl: account })).steamid;
	if (!steamid) throw Error();
	const ids = new Set(gamesData.map(steamId).filter(Boolean));
	const { games } = await request("IPlayerService/GetOwnedGames/v1/", {
		steamid, include_played_free_games: "1",
	});
	const stats = JSON.parse(readFileSync(file, "utf8"));
	let count = 0;
	for (const game of games) {
		const { appid, playtime_forever: minutes, playtime_2weeks: recent, rtime_last_played: last } = game;
		if (!ids.has(appid) || !Number.isSafeInteger(minutes) || minutes <= 0) continue;
		stats[appid] = { minutes, recent: recent ?? 0, last: last || undefined };
		count++;
	}
	if (!count) throw Error();
	writeFileSync(file, JSON.stringify(stats, null, 2) + "\n");
	console.log("Steam 同步完成", count);
}

if (!key) {
	console.log("未设置 STEAM_API_KEY，保留原数据");
} else {
	await sync().catch(() => {
		console.error("同步失败，请检查 Steam ID、密钥、游戏详情可见性及网络。");
		process.exitCode = 1;
	});
}
