import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { loadCapability } from "@oh-my-pi/pi-coding-agent/capability";
import { clearCache as clearFsCache } from "@oh-my-pi/pi-coding-agent/capability/fs";
import { settingsCapability } from "@oh-my-pi/pi-coding-agent/capability/settings";
import "@oh-my-pi/pi-coding-agent/discovery/claude";

describe("Claude settings discovery", () => {
	let tempDir: string;
	let homeDir: string;
	let projectDir: string;

	beforeEach(async () => {
		clearFsCache();
		tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "claude-settings-local-"));
		homeDir = path.join(tempDir, "home");
		projectDir = path.join(tempDir, "project");
		await fs.mkdir(path.join(homeDir, ".claude"), { recursive: true });
		await fs.mkdir(path.join(projectDir, ".claude"), { recursive: true });
	});

	afterEach(async () => {
		clearFsCache();
		await fs.rm(tempDir, { recursive: true, force: true });
	});

	test("loads project settings.local.json after settings.json", async () => {
		const projectSettingsPath = path.join(projectDir, ".claude", "settings.json");
		const projectLocalSettingsPath = path.join(projectDir, ".claude", "settings.local.json");

		await fs.writeFile(projectSettingsPath, JSON.stringify({ source: "project", shared: true }));
		await fs.writeFile(projectLocalSettingsPath, JSON.stringify({ source: "local", override: true }));

		const result = await loadCapability(settingsCapability.id, {
			cwd: projectDir,
			providers: ["claude"],
		});

		expect(result.warnings).toEqual([]);
		expect(result.items.map(item => item.path)).toEqual([projectSettingsPath, projectLocalSettingsPath]);
		expect(result.items.map(item => item.data.source)).toEqual(["project", "local"]);
	});
});
