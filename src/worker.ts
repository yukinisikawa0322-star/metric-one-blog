import handler, { createScheduledHandler, PluginBridge } from "@emdash-cms/cloudflare/worker";
 
export { PluginBridge };

// Isolated deployment smoke test only: a blank CMS must not expose public setup/admin.
export default {
	...handler,
	async fetch(request, env, ctx) {
		const url = new URL(request.url);
		const preview = (env as { METRIC_BLOG_PREVIEW?: string }).METRIC_BLOG_PREVIEW === "1"
			|| (url.hostname.startsWith("fix-blog-gtm-standard-") && url.hostname.endsWith(".workers.dev"));
		if (preview) {
			const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
			const bindings = env as { SESSION?: unknown; DB?: unknown; MEDIA?: unknown; IMAGES?: unknown };
			const ready = Boolean(bindings.SESSION && bindings.DB && bindings.MEDIA && bindings.IMAGES);
			if (url.pathname === "/__preview_health" && request.method === "GET") {
				return new Response(ready ? "Isolated preview bindings ready" : "Preview bindings incomplete", {
					status: ready ? 200 : 503, headers,
				});
			}
			return new Response("Not found", { status: 404, headers });
		}
		return handler.fetch!(request, env, ctx);
	},
	scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
