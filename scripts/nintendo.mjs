import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { gamesData } from "../src/data/games.ts";

const input = process.argv[2] || process.env.NINTENDO_BACKUP;
if (!input) process.exit(0);
const backup = JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
const cache = new URL("../src/data/nintendo.json", import.meta.url);
const data = JSON.parse(readFileSync(cache, "utf8"));
const time = Date.parse(backup.exportedAt);
if (!Number.isFinite(time) || !Array.isArray(backup.sources)) throw Error("备份格式无效");
if (time < Date.parse(data.exportedAt)) throw Error("备份早于现有记录");
const entries = data.entries;
let count = 0;
for (const { nintendoTitleId: id } of gamesData) {
	if (!id) continue;
	const matches = backup.sources.filter(s => s.provider === "NINTENDO" &&
		s.platform === "Nintendo Switch" && s.remoteGameId?.toLowerCase() === id);
	if (matches.length !== 1) continue;
	const { hoursKnown, hours, lastPlayedDate } = matches[0];
	if (!hoursKnown || !Number.isFinite(hours) || hours <= 0) continue;
	const minutes = Math.round(hours * 60);
	if (minutes < entries[id]?.minutes) continue;
	entries[id] = { minutes, last: /^\d{4}-\d\d-\d\d$/.test(lastPlayedDate) ? lastPlayedDate : undefined };
	count++;
}
if (!count) throw Error("没有可更新的 Switch 游戏");
const output = JSON.stringify({ exportedAt: backup.exportedAt, entries }, null, 2) + "\n";
if (output !== readFileSync(cache, "utf8")) {
	const tmp = new URL("nintendo.json." + process.pid + ".tmp", cache);
	writeFileSync(tmp, output);
	renameSync(tmp, cache);
}
console.log("Switch 备份匹配", count);
