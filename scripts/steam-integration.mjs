import { execFile } from "node:child_process";
import { promisify } from "node:util";

async function refresh() {
	try {
		await promisify(execFile)(process.execPath, [
			"--env-file-if-exists=.env", "scripts/nintendo.mjs",
		]);
	} catch {
		console.warn("Switch 备份读取失败，沿用上次数据");
	}
	try {
		const { stdout } = await promisify(execFile)(process.execPath, [
			"--env-file-if-exists=.env", "scripts/steam.mjs",
		]);
		console.log(stdout.trim());
	} catch {
		console.warn("Steam 同步失败，沿用上次数据");
	}
}

export default function steamSync() {
	let timer;
	return {
		name: "steam-sync",
		hooks: {
			"astro:build:start": refresh,
			"astro:server:start": () => {
				void refresh();
				timer = setInterval(refresh, 6 * 3600_000).unref();
			},
			"astro:server:done": () => clearInterval(timer),
		},
	};
}
