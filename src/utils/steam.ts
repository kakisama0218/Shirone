import type { GameItem } from "../types/gamesConfig.ts";

type Stats = Record<string, { minutes: number; recent?: number; last?: number }>;

export function steamId(game: GameItem) {
	if (game.steamAppId !== undefined) return game.steamAppId;
	if (game.name.includes("系列")) return false;
	return Number(game.link?.match(/^https:\/\/store\.steampowered\.com\/app\/(\d+)(?:\/|$)/)?.[1]) || false;
}

function duration(minutes: number) {
	return minutes > 0 && minutes < 60 ? minutes + " 分钟" : Number((minutes / 60).toFixed(1)) + " 小时";
}

export function withSteam(game: GameItem, stats: Stats): GameItem {
	const id = steamId(game);
	const entry = id && stats[id];
	if (!entry) return game;
	const { minutes, recent, last } = entry;
	const details = ["Steam"];
	if (recent !== undefined) details.push("近两周 " + duration(recent));
	if (last) details.push("上次游玩 " + new Date(last * 1000).toLocaleDateString("zh-CN", { timeZone: "Asia/Shanghai" }));
	return { ...game, hours: minutes / 60, playtime: duration(minutes), steamActivity: details.join(" · ") };
}
