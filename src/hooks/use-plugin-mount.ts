import { useOptionalHostBinding } from './use-host-bindings';
import type { PluginMount } from '../types';

/**
 * Where the host mounted this plugin: its slug, the mount's scope (platform,
 * project or service), and `basePath`, the URL the plugin's own links are
 * relative to. `undefined` when rendered outside a plugin mount.
 *
 * Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
 * Throws on a host that does not provide it.
 */
export function usePluginMount(): PluginMount | undefined {
  return useOptionalHostBinding('usePluginMount')();
}
