/**
 * Plugin-facing contract types. Kept dependency-free (no react-query, no
 * axios, no k8s client) so the SDK's own footprint never forces a version on
 * a plugin's toolchain — the host is free to implement these hooks with
 * whatever internal machinery it likes; only these shapes are the contract.
 */

// ═══════════════════════════════════════════════════════════
// useProjectContext()
// ═══════════════════════════════════════════════════════════

export interface PluginProject {
  /** Kubernetes resource name for the project; also its control-plane namespace. */
  name: string;
  displayName?: string;
}

export interface PluginOrganization {
  name: string;
  displayName?: string;
}

export interface PluginProjectContextValue {
  project: PluginProject | undefined;
  org: PluginOrganization | undefined;
  isLoading: boolean;
  error: Error | null;
}

// ═══════════════════════════════════════════════════════════
// usePluginFetch()
// ═══════════════════════════════════════════════════════════

/**
 * A `fetch`-like function pre-scoped to the current project's control plane
 * and already authenticated through the portal's session. `path` is just the
 * Kubernetes API path (e.g. `/apis/compute.miloapis.com/v1alpha1/namespaces/
 * default/workloads`) — the host prepends the project-scoped proxy prefix and
 * injects the session's auth. This is the only data path a plugin gets: there
 * is no plugin-declared backend, and a plugin never picks a base URL or auth
 * strategy itself. The trust and origin rules on {@link PluginPlatformFetch}
 * apply here too.
 */
export type PluginFetch = (path: string, init?: RequestInit) => Promise<Response>;

// ═══════════════════════════════════════════════════════════
// useResourceWatch()
// ═══════════════════════════════════════════════════════════

export type PluginWatchEventType = 'ADDED' | 'MODIFIED' | 'DELETED' | 'BOOKMARK' | 'ERROR';

export interface PluginWatchEvent<T = unknown> {
  type: PluginWatchEventType;
  object: T;
}

export interface UseResourceWatchOptions<T = unknown> {
  /** e.g. `compute.miloapis.com/v1alpha1/workloads`. Scoped to the current project. */
  resourceType: string;
  /** Watch a single named resource instead of a list. */
  name?: string;
  /** K8s namespace within the project's control plane. Defaults to `default`. */
  namespace?: string;
  labelSelector?: string;
  fieldSelector?: string;
  /** Set false to pause the subscription without unmounting. @default true */
  enabled?: boolean;
  /** Transform the raw watched object before it reaches `lastEvent`/`onEvent`. */
  transform?: (raw: unknown) => T;
  /** Imperative event handler, called for every event in addition to the returned state. */
  onEvent?: (event: PluginWatchEvent<T>) => void;
}

export interface UseResourceWatchResult<T = unknown> {
  /** Most recently received event, or `null` before the first one arrives. */
  lastEvent: PluginWatchEvent<T> | null;
  /** Whether the underlying watch stream is currently connected. */
  isConnected: boolean;
  error: Error | null;
}

// ═══════════════════════════════════════════════════════════
// useResourceQuota() / useRequestQuotaIncrease()
// ═══════════════════════════════════════════════════════════

/** Whose quota to read: the current project's, or its organization's. */
export type PluginQuotaScope = 'organization' | 'project';

export interface UseResourceQuotaOptions {
  /**
   * The quota resource type as registered with the quota system, e.g.
   * `ipam.miloapis.com/public-ipv4claims`. This is the quota system's
   * identifier, not a `useResourceWatch` group/version/resource path.
   */
  resourceType: string;
  scope: PluginQuotaScope;
}

/**
 * The host's verdict on one quota for the current project or organization.
 * Same meaning and copy as the portal's own quota-gated pages.
 *
 * The verdict fails open: a missing or unreadable allowance bucket reads as
 * `isUnknown: true, denied: false`, because for most resources the API's 403
 * is the real gate. For a resource that defaults to zero (e.g. public IPv4),
 * treat `isUnknown` as "not allowed" yourself — the SDK doesn't choose.
 */
export interface ResourceQuotaVerdict {
  /** True until the host has read the quota. Never pair with `denied`. */
  isLoading: boolean;
  /** The host couldn't tell (no bucket, read failed, or not a counted resource). */
  isUnknown: boolean;
  /** Definitive "used up": never true while loading or unknown. */
  denied: boolean;
  /** Human-readable reason, set only when `denied`. */
  deniedReason?: string;
  /** Set only when the quota is known. */
  limit?: number;
  allocated?: number;
  available?: number;
}

export interface QuotaIncreaseRequest {
  /** Same identifier as `UseResourceQuotaOptions.resourceType`. */
  resourceType: string;
  scope: PluginQuotaScope;
  /**
   * Optional extra context added to the prefilled request, e.g.
   * "Public IPv4 for a network load balancer."
   */
  context?: string;
}

/** Opens the portal's quota increase request, prefilled for one quota. */
export type RequestQuotaIncrease = (request: QuotaIncreaseRequest) => void;

// ═══════════════════════════════════════════════════════════
// useViewer() (@since 1.2.0)
// ═══════════════════════════════════════════════════════════

/** The person signed in to the portal. */
export interface PluginViewer {
  /** The Milo User resource name (the session's `sub`). */
  name: string;
  email?: string;
  /** Given and family name, or the email when the user has neither. */
  displayName: string;
}

export interface PluginViewerValue {
  /** `undefined` when the caller has no User record, e.g. a service account. */
  viewer: PluginViewer | undefined;
}

// ═══════════════════════════════════════════════════════════
// usePluginMount() (@since 1.2.0)
// ═══════════════════════════════════════════════════════════

/** Which of the host's plugin mounts rendered the plugin. */
export type PluginMountScope = 'platform' | 'project' | 'service';

export interface PluginMount {
  slug: string;
  scope: PluginMountScope;
  /**
   * The URL the plugin's pages are relative to, e.g. `/plugins/metal` or
   * `/customers/projects/p1/plugins/metal`. No trailing slash.
   */
  basePath: string;
  /** Set for the `project` scope. */
  projectName?: string;
  /** Set for the `service` scope: the Service resource name. */
  serviceName?: string;
}

// ═══════════════════════════════════════════════════════════
// usePlatformFetch() / useProjectFetch() (@since 1.2.0)
// ═══════════════════════════════════════════════════════════

/**
 * A `fetch` to the platform API, outside any project, authenticated through
 * the portal's session. Like `PluginFetch`, `path` is just the Kubernetes API
 * path; the host picks the base URL and auth.
 *
 * The fetch carries the signed-in user's full authority: whatever the user may
 * do on the platform API, the plugin can do through it. A host must therefore
 * load only plugins it trusts.
 *
 * The host MUST NOT let `path` change the origin the request goes to, because
 * the request carries the user's credentials. This holds for every value of
 * `path`, both in the browser and in any proxy the host forwards through.
 */
export type PluginPlatformFetch = (path: string, init?: RequestInit) => Promise<Response>;

/**
 * A `fetch` scoped to a named project's control plane, usable from any mount.
 * `usePluginFetch()` reaches only the mount's own project; this takes the
 * project per call.
 *
 * The fetch carries the signed-in user's full authority in the named project.
 * `project` picks a control plane; it is not a permission limit. The trust and
 * origin rules on {@link PluginPlatformFetch} apply here too.
 */
export type PluginProjectFetch = (
  project: string,
  path: string,
  init?: RequestInit
) => Promise<Response>;

// ═══════════════════════════════════════════════════════════
// useSessionChange() (@since 1.2.0)
// ═══════════════════════════════════════════════════════════

/**
 * What the host learned about the signed-in user.
 *
 * - `checking`: the tab was hidden or restored, and the host is confirming who
 *   is signed in. Hold writes until the next event.
 * - `confirmed`: the same user is still signed in. Held work may go on.
 * - `changed`: another user is signed in. Discard everything the previous user
 *   loaded; never send a held write.
 * - `ended`: no one is signed in, or the user may no longer use this portal.
 *   Treat as signed out; the host is already sending the browser to sign in.
 *
 * When the host cannot reach the server, no event follows `checking`: the
 * hold stays while the host retries.
 */
export type PluginSessionEventType = 'checking' | 'confirmed' | 'changed' | 'ended';

export interface PluginSessionEvent {
  type: PluginSessionEventType;
  /** The user the plugin's data belongs to before this event. */
  previous: string | null;
  /** The user signed in after this event (`null` for `checking` and `ended`). */
  current: string | null;
}

export type PluginSessionListener = (event: PluginSessionEvent) => void;

// ═══════════════════════════════════════════════════════════
// Host binding contract
// ═══════════════════════════════════════════════════════════

/**
 * The real implementations the host supplies behind the plugin-facing hooks.
 * Never imported by a plugin — only by cloud-portal, via `./host`. Shaped as
 * a bag of hooks (not a single fetch/watch pair) so the host can freely use
 * its own React Query / watch-manager internals in each implementation.
 */
export interface PortalPluginHostBindings {
  useProjectContext(): PluginProjectContextValue;
  usePluginFetch(): PluginFetch;
  useResourceWatch<T = unknown>(options: UseResourceWatchOptions<T>): UseResourceWatchResult<T>;
  /** @since 1.1.0 — must stay live: re-render when the allowance bucket changes. */
  useResourceQuota(options: UseResourceQuotaOptions): ResourceQuotaVerdict;
  /** @since 1.1.0 */
  useRequestQuotaIncrease(): RequestQuotaIncrease;

  // Optional because not every host provides them (cloud-portal does not
  // yet). The matching hook throws when its binding is missing.

  /** @since 1.2.0 */
  useViewer?(): PluginViewerValue;
  /** @since 1.2.0. Returns `undefined` outside a plugin mount. */
  usePluginMount?(): PluginMount | undefined;
  /**
   * @since 1.2.0. Carries the user's full authority, and `path` must never
   * change the request's origin. See {@link PluginPlatformFetch}.
   */
  usePlatformFetch?(): PluginPlatformFetch;
  /**
   * @since 1.2.0. Same authority and origin rules as `usePlatformFetch`. See
   * {@link PluginProjectFetch}.
   */
  useProjectFetch?(): PluginProjectFetch;
  /**
   * @since 1.2.0. Calls `listener` with every session event while mounted.
   * The host must call the latest `listener` without resubscribing when its
   * identity changes.
   */
  useSessionChange?(listener: PluginSessionListener): void;
}
