import { t as PortalPluginHostContext } from "./context-Cl6RRw0h.js";
import { useContext } from "react";
//#region src/hooks/use-host-bindings.ts
/**
* Every plugin-facing hook delegates to the host's real implementation rather
* than containing any logic itself — the SDK is a contract, not a client
* library. This throws with a specific, actionable message rather than
* silently returning defaults, because a missing binding here almost always
* means the MF shared-singleton wiring is wrong, not that the plugin did
* something incorrectly.
*/
function useHostBindings(hookName) {
	const bindings = useContext(PortalPluginHostContext);
	if (!bindings) throw new Error(`${hookName}() was called outside the portal host's PortalPluginHostProvider. This usually means @datum-cloud/portal-plugin-sdk is not registered as a Module Federation shared singleton on the host, so the plugin's import resolved to a separate, unbound copy of this package instead of the host's — see @datum-cloud/portal-plugin-sdk/host.`);
	return bindings;
}
/**
* The host's implementation of an optional binding. Throws when the host
* does not provide it, so a plugin learns at once that it is on a host
* without this hook, rather than reading `undefined` as an answer.
*/
function useOptionalHostBinding(name) {
	const binding = useHostBindings(name)[name];
	if (!binding) throw new Error(`${name}() is not provided by this portal host.`);
	return binding;
}
//#endregion
//#region src/hooks/use-project-context.ts
/**
* The current project and organization the plugin is mounted under. Backed
* by the host's own project-resolution state (session, route params, and the
* project/org fetch) — a plugin never resolves this itself.
*/
function useProjectContext() {
	return useHostBindings("useProjectContext").useProjectContext();
}
//#endregion
//#region src/hooks/use-plugin-fetch.ts
/**
* A `fetch` pre-scoped to the current project's control plane and mediated
* through the portal's authenticated Milo proxy. This is the only data path
* a plugin gets — every API call a plugin issues, including calls to a
* service's own aggregated apiserver, must go through it. There is no
* plugin-declared backend.
*/
function usePluginFetch() {
	return useHostBindings("usePluginFetch").usePluginFetch();
}
//#endregion
//#region src/hooks/use-resource-watch.ts
/**
* Live updates for a resource in the current project's control plane,
* through the portal's existing watch stream (the same multiplexed SSE
* connection built-in pages use — a plugin never opens its own watch
* connection to Kubernetes).
*/
function useResourceWatch(options) {
	return useHostBindings("useResourceWatch").useResourceWatch(options);
}
//#endregion
//#region src/hooks/use-resource-quota.ts
/**
* Whether the current project (or its organization) has quota left for a
* resource, so a plugin can disable a create action before the API refuses
* it. Stays live: the verdict updates when the allowance bucket changes.
*
* The verdict fails open (`isUnknown: true, denied: false`) when the host
* can't read the quota. For resources that default to zero, such as public
* IPv4, gate on `denied || isUnknown` instead of `denied` alone.
*
* Requires SDK 1.1.0 — declare `sdk.range: "^1.1.0"` in the plugin manifest.
*/
function useResourceQuota(options) {
	return useHostBindings("useResourceQuota").useResourceQuota(options);
}
//#endregion
//#region src/hooks/use-request-quota-increase.ts
/**
* Returns an action that opens the portal's quota increase request (the
* same prefilled support message portal pages open), for a resource type
* and scope. Pair it with `useResourceQuota` to offer "Request more" when
* the quota is used up.
*
* Requires SDK 1.1.0 — declare `sdk.range: "^1.1.0"` in the plugin manifest.
*/
function useRequestQuotaIncrease() {
	return useHostBindings("useRequestQuotaIncrease").useRequestQuotaIncrease();
}
//#endregion
//#region src/hooks/use-viewer.ts
/**
* The person signed in to the portal. `viewer` is `undefined` when the caller
* has no User record, e.g. a service account.
*
* Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
* Throws on a host that does not provide it.
*/
function useViewer() {
	return useOptionalHostBinding("useViewer")();
}
//#endregion
//#region src/hooks/use-plugin-mount.ts
/**
* Where the host mounted this plugin: its slug, the mount's scope (platform,
* project or service), and `basePath`, the URL the plugin's own links are
* relative to. `undefined` when rendered outside a plugin mount.
*
* Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
* Throws on a host that does not provide it.
*/
function usePluginMount() {
	return useOptionalHostBinding("usePluginMount")();
}
//#endregion
//#region src/hooks/use-platform-fetch.ts
/**
* A `fetch` to the platform API, outside any project, authenticated through
* the portal's session. Use `usePluginFetch()` for the mount's own project.
*
* The fetch acts with the signed-in user's full authority. `path` is an API
* path only, never a URL.
*
* Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
* Throws on a host that does not provide it.
*/
function usePlatformFetch() {
	return useOptionalHostBinding("usePlatformFetch")();
}
//#endregion
//#region src/hooks/use-project-fetch.ts
/**
* A `fetch` scoped to a named project's control plane, from any mount:
* `projectFetch('p1', '/apis/...')`. Use `usePluginFetch()` for the mount's
* own project.
*
* The fetch acts with the signed-in user's full authority. `path` is an API
* path only, never a URL.
*
* Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
* Throws on a host that does not provide it.
*/
function useProjectFetch() {
	return useOptionalHostBinding("useProjectFetch")();
}
//#endregion
//#region src/hooks/use-session-change.ts
/**
* Calls `listener` with every session event while the component is mounted:
* `checking` (hold writes), `confirmed` (the same user; go on), `changed`
* (another user; discard the previous user's data and held writes) and
* `ended` (signed out). The host always calls the latest `listener`, so an
* inline function is fine.
*
* Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
* Throws on a host that does not provide it.
*/
function useSessionChange(listener) {
	useOptionalHostBinding("useSessionChange")(listener);
}
//#endregion
//#region src/version.ts
/**
* Identity the host and a plugin's manifest both refer to. `SDK_VERSION`
* follows the semver discipline from docs/enhancements/portal-plugin-system.md:
* additive changes (new hook, new optional field) are minor releases;
* removing an extension point or a hook is major, with a deprecation window.
* The host compares its own advertised version against a plugin manifest's
* `sdk.range` and refuses to load on a mismatch (`Compatible=False`) — this
* constant is that source of truth on the SDK side.
*/
const SDK_NAME = "@datum-cloud/portal-plugin-sdk";
const SDK_VERSION = "1.2.0";
//#endregion
export { SDK_NAME, SDK_VERSION, usePlatformFetch, usePluginFetch, usePluginMount, useProjectContext, useProjectFetch, useRequestQuotaIncrease, useResourceQuota, useResourceWatch, useSessionChange, useViewer };

//# sourceMappingURL=index.js.map
