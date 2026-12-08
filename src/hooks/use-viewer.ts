import { useOptionalHostBinding } from './use-host-bindings';
import type { PluginViewerValue } from '../types';

/**
 * The person signed in to the portal. `viewer` is `undefined` when the caller
 * has no User record, e.g. a service account.
 *
 * Requires SDK 1.2.0. Declare `sdk.range: "^1.2.0"` in the plugin manifest.
 * Throws on a host that does not provide it.
 */
export function useViewer(): PluginViewerValue {
  return useOptionalHostBinding('useViewer')();
}
