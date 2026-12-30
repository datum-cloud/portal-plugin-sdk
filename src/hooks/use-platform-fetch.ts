import { useOptionalHostBinding } from './use-host-bindings';
import type { PluginPlatformFetch } from '../types';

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
export function usePlatformFetch(): PluginPlatformFetch {
  return useOptionalHostBinding('usePlatformFetch')();
}
