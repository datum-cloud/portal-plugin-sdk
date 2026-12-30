# @datum-cloud/portal-plugin-sdk

The host-contract package for cloud-portal's [Portal Plugin
System](https://github.com/datum-cloud/cloud-portal/blob/main/docs/enhancements/portal-plugin-system.md).
A service team's plugin imports this package to reach what the
host provides — never a plugin-declared backend, and never a hand-rolled
stand-in.

```tsx
import { useProjectContext, usePluginFetch, useResourceWatch } from '@datum-cloud/portal-plugin-sdk';

function InstanceList() {
  const { project } = useProjectContext();
  const pluginFetch = usePluginFetch();
  const { lastEvent } = useResourceWatch({
    resourceType: 'compute.miloapis.com/v1alpha1/workloads',
  });

  // pluginFetch is pre-scoped to `project`'s control plane and already
  // authenticated — the path below is just the K8s API path.
  // await pluginFetch('/apis/compute.miloapis.com/v1alpha1/namespaces/default/workloads')

  return <div>{project?.displayName}</div>;
}
```

## Quota-gated actions (SDK 1.1.0+)

`useResourceQuota` gives the same verdict the portal's own pages use, so a
plugin can disable a create action before the API refuses it.
`useRequestQuotaIncrease` opens the portal's prefilled quota increase request.

```tsx
import { useRequestQuotaIncrease, useResourceQuota } from '@datum-cloud/portal-plugin-sdk';

const IPV4 = 'ipam.miloapis.com/public-ipv4claims';

function AddIPv4Button({ onAdd }: { onAdd: () => void }) {
  const quota = useResourceQuota({ resourceType: IPV4, scope: 'project' });
  const requestIncrease = useRequestQuotaIncrease();

  if (quota.isLoading) return <button disabled>Add IPv4 address</button>;

  // Public IPv4 defaults to 0, so "unknown" means "not allowed" here.
  if (quota.denied || quota.isUnknown) {
    return (
      <button
        onClick={() =>
          requestIncrease({
            resourceType: IPV4,
            scope: 'project',
            context: 'Public IPv4 for a network load balancer.',
          })
        }
      >
        Request IPv4 address
      </button>
    );
  }
  return <button onClick={onAdd}>Add IPv4 address</button>;
}
```

The verdict **fails open**: when the host can't read the quota it returns
`isUnknown: true, denied: false`, because for most resources the API's 403 is
the real gate. Gate on `denied` alone for those, and on `denied || isUnknown`
for resources that default to zero. The API remains the final check either
way.

A plugin that calls these hooks must declare `sdk.range: "^1.1.0"`.

## Viewer, mount and session (SDK 1.2.0+)

These five hooks are staff-portal only until cloud-portal binds them too. See
[Host support](#host-support) for what a plugin sees on a host without them.

| Hook                       | Returns                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `useViewer()`              | `{ viewer }`: the signed-in user's `name`, `email` and `displayName`, or `undefined`    |
| `usePluginMount()`         | The mount's `slug`, `scope` (`platform`, `project` or `service`) and `basePath`         |
| `usePlatformFetch()`       | A `fetch` to the platform API, outside any project                                      |
| `useProjectFetch()`        | A `fetch` to a named project's control plane: `projectFetch('p1', path)`                |
| `useSessionChange(fn)`     | Nothing; calls `fn` with each session event while the component is mounted              |

Session events have the shape `{ type, previous, current }`, where
`previous` and `current` are user names:

| `type`      | Meaning                                       | What the plugin does                            |
| ----------- | --------------------------------------------- | ----------------------------------------------- |
| `checking`  | The host is confirming who is signed in       | Hold writes                                     |
| `confirmed` | The same user is still signed in              | Send held writes                                |
| `changed`   | Another user is signed in                     | Discard the previous user's data and held writes |
| `ended`     | No one is signed in                           | Discard everything; the host signs the user in again |

This page shows the viewer, and drops the plugin's data when the user changes or
the page unmounts:

```tsx
import { usePluginMount, useSessionChange, useViewer } from '@datum-cloud/portal-plugin-sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';

function Header() {
  const { viewer } = useViewer();
  const mount = usePluginMount();
  if (!mount) return null;
  return <Link to={`${mount.basePath}/devices`}>Devices for {viewer?.displayName}</Link>;
}

export function DevicesPage() {
  // The plugin's own cache. The host shares its react-query module with
  // plugins, so useQueryClient() without this provider returns the host's
  // client, and clearing that would drop the portal's data too. Created per
  // mount, because no session event arrives while the page is unmounted.
  const [queryClient] = useState(() => new QueryClient());
  useSessionChange((event) => {
    // Drop what the previous user loaded.
    if (event.type === 'changed' || event.type === 'ended') queryClient.clear();
  });
  return (
    <QueryClientProvider client={queryClient}>
      <Header />
    </QueryClientProvider>
  );
}
```

### Fetch authority

`usePlatformFetch()` and `useProjectFetch()` act with the signed-in user's full
authority: a plugin can do through them whatever that user can do. Two rules
follow for a host:

- Load only plugins you trust. The project passed to `useProjectFetch()` picks a
  control plane; it does not limit what the plugin can reach.
- Never let `path` change the origin a request goes to, in the browser or in a
  proxy behind it. The request carries the user's credentials.

`usePluginFetch()` carries the same credentials, so both rules apply to it too. A
plugin passes an API path such as `/apis/...`, never a URL.

### Host support

| Hooks                                                                                         | staff-portal   | cloud-portal |
| --------------------------------------------------------------------------------------------- | -------------- | ------------ |
| `useViewer`, `usePluginMount`, `usePlatformFetch`, `useProjectFetch`, `useSessionChange`      | From SDK 1.2.0 | Not yet      |
| Every other hook                                                                              | Yes            | Yes          |

staff-portal supports the five hooks from its first release on SDK 1.2.0. What a
plugin sees on a host without them depends on the host's SDK version:

- **Older than 1.2.0:** the host does not load a plugin that declares
  `sdk.range: "^1.2.0"`.
- **1.2.0 or later, hook not bound:** the plugin loads, and calling the hook
  throws `<hook>() is not provided by this portal host.` during render. Unless
  the plugin has its own error boundary, the host's boundary catches the error
  and removes the plugin's content from that part of the page.

`sdk.range` checks the host's SDK version, not which hooks it binds. Until
cloud-portal binds these hooks, call them only in a plugin built for
staff-portal.

A plugin that calls these hooks must declare `sdk.range: "^1.2.0"`.

## Why a singleton, not a normal npm dependency

Plugins are loaded via Module Federation, in the host's own JavaScript realm.
If a plugin bundled its own copy of this package, its `useContext()` calls
would read from its own private Context — never the host's. The host
registers `@datum-cloud/portal-plugin-sdk` as an **eager singleton** shared
module (see cloud-portal's `federation-host.ts`), the same way it shares
`react` and `react-router`, so every plugin resolves the host's exact module
instance at runtime regardless of what version it was built against.

## Two entry points, two audiences

- `@datum-cloud/portal-plugin-sdk` — the plugin-facing surface: `useProjectContext`,
  `usePluginFetch`, `useResourceWatch`, `useResourceQuota`,
  `useRequestQuotaIncrease`, the 1.2.0 hooks (`useViewer`, `usePluginMount`,
  `usePlatformFetch`, `useProjectFetch`, `useSessionChange`), and their
  result types. This is the
  package a plugin repository actually calls.
- `@datum-cloud/portal-plugin-sdk/host` — host-only wiring
  (`PortalPluginHostProvider`), imported by cloud-portal to supply the real
  implementations behind those hooks. A plugin should never import this.

## Versioning

The host advertises its SDK version; a plugin manifest whose `sdk.range`
doesn't match is not loaded (`Compatible=False`). Per the enhancement doc:
additive changes (a new optional field, a new hook) are **minor**; removing a
hook or a required field is **major**, with a deprecation window. Both entry
points are part of that same contract — a breaking change to either is a
major bump.

## Development

```bash
pnpm install
pnpm build
pnpm test
pnpm typecheck
```
