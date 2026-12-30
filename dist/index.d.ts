import { C as UseResourceWatchResult, S as UseResourceWatchOptions, a as PluginPlatformFetch, b as ResourceQuotaVerdict, c as PluginProjectFetch, d as PluginSessionEventType, f as PluginSessionListener, g as PluginWatchEventType, h as PluginWatchEvent, i as PluginOrganization, l as PluginQuotaScope, m as PluginViewerValue, n as PluginMount, o as PluginProject, p as PluginViewer, r as PluginMountScope, s as PluginProjectContextValue, t as PluginFetch, u as PluginSessionEvent, v as QuotaIncreaseRequest, x as UseResourceQuotaOptions, y as RequestQuotaIncrease } from "./types-DxAWrgMn.js";
//#region src/hooks/use-project-context.d.ts
/**
 * The current project and organization the plugin is mounted under. Backed
 * by the host's own project-resolution state (session, route params, and the
 * project/org fetch) — a plugin never resolves this itself.
 */
declare function useProjectContext(): PluginProjectContextValue;
//#endregion
//#region src/hooks/use-plugin-fetch.d.ts
/**
 * A `fetch` pre-scoped to the current project's control plane and mediated
 * through the portal's authenticated Milo proxy. This is the only data path
 * a plugin gets — every API call a plugin issues, including calls to a
 * service's own aggregated apiserver, must go through it. There is no
 * plugin-declared backend.
 */
declare function usePluginFetch(): PluginFetch;
//#endregion
//#region src/hooks/use-resource-watch.d.ts
/**
 * Live updates for a resource in the current project's control plane,
 * through the portal's existing watch stream (the same multiplexed SSE
 * connection built-in pages use — a plugin never opens its own watch
 * connection to Kubernetes).
 */
declare function useResourceWatch<T = unknown>(options: UseResourceWatchOptions<T>): UseResourceWatchResult<T>;
//#endregion
//#region src/hooks/use-resource-quota.d.ts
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
declare function useResourceQuota(options: UseResourceQuotaOptions): ResourceQuotaVerdict;
//#endregion
//#region src/hooks/use-request-quota-increase.d.ts
/**
 * Returns an action that opens the portal's quota increase request (the
 * same prefilled support message portal pages open), for a resource type
 * and scope. Pair it with `useResourceQuota` to offer "Request more" when
 * the quota is used up.
 *
 * Requires SDK 1.1.0 — declare `sdk.range: "^1.1.0"` in the plugin manifest.
 */
declare function useRequestQuotaIncrease(): RequestQuotaIncrease;
//#endregion
//#region src/hooks/use-viewer.d.ts
/**
 * The person signed in to the portal. `viewer` is `undefined` when the caller
 * has no User record, e.g. a service account.
 *
 * Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
 * Throws on a host that does not provide it.
 */
declare function useViewer(): PluginViewerValue;
//#endregion
//#region src/hooks/use-plugin-mount.d.ts
/**
 * Where the host mounted this plugin: its slug, the mount's scope (platform,
 * project or service), and `basePath`, the URL the plugin's own links are
 * relative to. `undefined` when rendered outside a plugin mount.
 *
 * Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
 * Throws on a host that does not provide it.
 */
declare function usePluginMount(): PluginMount | undefined;
//#endregion
//#region src/hooks/use-platform-fetch.d.ts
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
declare function usePlatformFetch(): PluginPlatformFetch;
//#endregion
//#region src/hooks/use-project-fetch.d.ts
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
declare function useProjectFetch(): PluginProjectFetch;
//#endregion
//#region src/hooks/use-session-change.d.ts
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
declare function useSessionChange(listener: PluginSessionListener): void;
//#endregion
//#region src/version.d.ts
/**
 * Identity the host and a plugin's manifest both refer to. `SDK_VERSION`
 * follows the semver discipline from docs/enhancements/portal-plugin-system.md:
 * additive changes (new hook, new optional field) are minor releases;
 * removing an extension point or a hook is major, with a deprecation window.
 * The host compares its own advertised version against a plugin manifest's
 * `sdk.range` and refuses to load on a mismatch (`Compatible=False`) — this
 * constant is that source of truth on the SDK side.
 */
declare const SDK_NAME = "@datum-cloud/portal-plugin-sdk";
declare const SDK_VERSION = "1.2.0";
//#endregion
export { type PluginFetch, type PluginMount, type PluginMountScope, type PluginOrganization, type PluginPlatformFetch, type PluginProject, type PluginProjectContextValue, type PluginProjectFetch, type PluginQuotaScope, type PluginSessionEvent, type PluginSessionEventType, type PluginSessionListener, type PluginViewer, type PluginViewerValue, type PluginWatchEvent, type PluginWatchEventType, type QuotaIncreaseRequest, type RequestQuotaIncrease, type ResourceQuotaVerdict, SDK_NAME, SDK_VERSION, type UseResourceQuotaOptions, type UseResourceWatchOptions, type UseResourceWatchResult, usePlatformFetch, usePluginFetch, usePluginMount, useProjectContext, useProjectFetch, useRequestQuotaIncrease, useResourceQuota, useResourceWatch, useSessionChange, useViewer };
//# sourceMappingURL=index.d.ts.map
