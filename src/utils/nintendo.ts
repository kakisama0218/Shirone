import type { GameItem } from "../types/gamesConfig.ts";
import data from "../data/nintendo.json";

const entries: Record<string, { minutes: number; last?: string }> = data.entries;

export function withNintendo(game: GameItem): GameItem {
	const entry = game.nintendoTitleId && entries[game.nintendoTitleId];
	if (!entry || game.steamActivity) return game;
	const hours = entry.minutes / 60;
	const previous = game.hours ?? Number.parseFloat(game.playtime ?? "0");
	const playtime = Number(hours.toFixed(1)) + " 小时";
	const details = ["Switch"];
	if (hours < previous) details.push("账号记录 " + Math.floor(hours) + " 小时 " + entry.minutes % 60 + " 分钟");
	if (entry.last) details.push("上次游玩 " + entry.last);
	const result = { ...game, nintendoActivity: details.join(" · ") };
	if (hours <= previous) return result;
	return {
		...result, hours, playtime,
		description: /^累计游玩[\d.]+\s*小时。$/.test(game.description) ? "累计游玩" + playtime + "。" : game.description,
	};
}
