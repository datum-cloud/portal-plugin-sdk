import { PortalPluginHostContext } from '../context';
import type { PortalPluginHostBindings } from '../types';
import { useContext } from 'react';

/**
 * Every plugin-facing hook delegates to the host's real implementation rather
 * than containing any logic itself — the SDK is a contract, not a client
 * library. This throws with a specific, actionable message rather than
 * silently returning defaults, because a missing binding here almost always
 * means the MF shared-singleton wiring is wrong, not that the plugin did
 * something incorrectly.
 */
export function useHostBindings(hookName: string): PortalPluginHostBindings {
  const bindings = useContext(PortalPluginHostContext);
  if (!bindings) {
    throw new Error(
      `${hookName}() was called outside the portal host's PortalPluginHostProvider. ` +
        'This usually means @datum-cloud/portal-plugin-sdk is not registered as a Module ' +
        "Federation shared singleton on the host, so the plugin's import resolved to a " +
        "separate, unbound copy of this package instead of the host's — see " +
        '@datum-cloud/portal-plugin-sdk/host.'
    );
  }
  return bindings;
}

/** Binding names added after 1.1.0, which a host may leave out. */
export type OptionalHostBindingName = {
  [K in keyof PortalPluginHostBindings]-?: undefined extends PortalPluginHostBindings[K] ? K : never;
}[keyof PortalPluginHostBindings];

/**
 * The host's implementation of an optional binding. Throws when the host
 * does not provide it, so a plugin learns at once that it is on a host
 * without this hook, rather than reading `undefined` as an answer.
 */
export function useOptionalHostBinding<K extends OptionalHostBindingName>(
  name: K
): NonNullable<PortalPluginHostBindings[K]> {
  const binding = useHostBindings(name)[name];
  if (!binding) {
    throw new Error(`${name}() is not provided by this portal host.`);
  }
  return binding as NonNullable<PortalPluginHostBindings[K]>;
}
