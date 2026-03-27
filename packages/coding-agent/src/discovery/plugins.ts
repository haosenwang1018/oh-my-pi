import { registerProvider } from "../capability";
import { type Skill, skillCapability } from "../capability/skill";
import type { LoadContext, LoadResult } from "../capability/types";
import { getEnabledPlugins, resolvePluginSkillPaths } from "../extensibility/plugins/loader";
import { scanSkillsFromDir } from "./helpers";

const PROVIDER_ID = "native-plugins";
const DISPLAY_NAME = "OMP Plugins";
const PRIORITY = 75;

async function loadSkills(ctx: LoadContext): Promise<LoadResult<Skill>> {
	const items: Skill[] = [];
	const warnings: string[] = [];
	const plugins = await getEnabledPlugins(ctx.cwd);

	const results = await Promise.all(
		plugins.flatMap(plugin =>
			resolvePluginSkillPaths(plugin).map(dir =>
				scanSkillsFromDir(ctx, {
					dir,
					providerId: PROVIDER_ID,
					level: "user",
				}),
			),
		),
	);

	for (const result of results) {
		items.push(...result.items);
		if (result.warnings) warnings.push(...result.warnings);
	}

	return { items, warnings };
}

registerProvider<Skill>(skillCapability.id, {
	id: PROVIDER_ID,
	displayName: DISPLAY_NAME,
	description: "Load skills declared by installed OMP plugins",
	priority: PRIORITY,
	load: loadSkills,
});
