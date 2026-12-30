---
'@datum-cloud/portal-plugin-sdk': minor
---

Add `useViewer`, `usePluginMount`, `usePlatformFetch`, `useProjectFetch` and
`useSessionChange`, backed by new optional host bindings. staff-portal provides
all five; on a host that doesn't, the hook throws
`<hook>() is not provided by this portal host.` cloud-portal needs no change.
A plugin that uses them must declare `sdk.range: "^1.2.0"`. `SDK_VERSION` is
now `1.2.0`.
