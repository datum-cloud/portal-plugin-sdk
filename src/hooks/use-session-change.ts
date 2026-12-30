import { useOptionalHostBinding } from './use-host-bindings';
import type { PluginSessionListener } from '../types';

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
export function useSessionChange(listener: PluginSessionListener): void {
  useOptionalHostBinding('useSessionChange')(listener);
}
