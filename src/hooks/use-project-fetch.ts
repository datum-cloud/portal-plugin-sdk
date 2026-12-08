import { useOptionalHostBinding } from './use-host-bindings';
import type { PluginProjectFetch } from '../types';

/**
 * A `fetch` scoped to a named project's control plane, from any mount:
 * `projectFetch('p1', '/apis/...')`. Use `usePluginFetch()` for the mount's
 * own project.
 *
 * Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
 * Throws on a host that does not provide it.
 */
export function useProjectFetch(): PluginProjectFetch {
  return useOptionalHostBinding('useProjectFetch')();
}
