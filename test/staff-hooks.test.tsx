import { PortalPluginHostProvider } from '../src/host';
import {
  SDK_VERSION,
  usePlatformFetch,
  usePluginMount,
  useProjectFetch,
  useSessionChange,
  useViewer,
} from '../src/index';
import type {
  PluginMount,
  PluginPlatformFetch,
  PluginProjectFetch,
  PluginSessionEvent,
  PluginSessionListener,
  PluginViewerValue,
} from '../src/index';
import type { PortalPluginHostBindings } from '../src/types';
import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

/** The 1.1.0 bindings only: what cloud-portal passes today. */
function baseBindings(): PortalPluginHostBindings {
  return {
    useProjectContext: () => ({ project: undefined, org: undefined, isLoading: false, error: null }),
    usePluginFetch: () => async () => new Response(null),
    useResourceWatch: () => ({ lastEvent: null, isConnected: false, error: null }),
    useResourceQuota: () => ({ isLoading: false, isUnknown: true, denied: false }),
    useRequestQuotaIncrease: () => () => {},
  };
}

// Independent copies of staff-portal's types
// (app/modules/plugins/client/sdk/staff-sdk.types.ts, datum-cloud/staff-portal#944),
// not imports of the SDK's, so a drift in the SDK's shapes fails `tsc`.
interface StaffViewerValue {
  viewer: { name: string; email?: string; displayName: string } | undefined;
}
interface StaffMount {
  slug: string;
  scope: 'platform' | 'project' | 'service';
  basePath: string;
  projectName?: string;
  serviceName?: string;
}
interface StaffSessionEvent {
  type: 'checking' | 'confirmed' | 'changed' | 'ended';
  previous: string | null;
  current: string | null;
}

/**
 * Same shape as staff-portal's `StaffPortalPluginHostBindings`: it extends the
 * SDK bindings and makes the 1.2.0 members required. This must keep compiling.
 */
interface StaffShapedBindings extends PortalPluginHostBindings {
  useViewer(): StaffViewerValue;
  usePluginMount(): StaffMount | undefined;
  usePlatformFetch(): (path: string, init?: RequestInit) => Promise<Response>;
  useProjectFetch(): (project: string, path: string, init?: RequestInit) => Promise<Response>;
  useSessionChange(listener: (event: StaffSessionEvent) => void): void;
}

function renderWith(bindings: PortalPluginHostBindings, ui: React.ReactNode) {
  return render(<PortalPluginHostProvider bindings={bindings}>{ui}</PortalPluginHostProvider>);
}

describe('SDK 1.2.0 hooks', () => {
  it('advertise SDK 1.2.0', () => {
    expect(SDK_VERSION).toBe('1.2.0');
  });

  it('accept a host that binds every 1.2.0 member as required', () => {
    expectTypeOf<StaffShapedBindings>().toMatchTypeOf<PortalPluginHostBindings>();
    expectTypeOf<StaffViewerValue>().toEqualTypeOf<PluginViewerValue>();
    expectTypeOf<StaffMount>().toEqualTypeOf<PluginMount>();
    expectTypeOf<StaffSessionEvent>().toEqualTypeOf<PluginSessionEvent>();
  });

  it('return the viewer and mount from the host', () => {
    const mount: PluginMount = {
      slug: 'metal',
      scope: 'project',
      basePath: '/customers/projects/p1/plugins/metal',
      projectName: 'p1',
    };
    const bindings: StaffShapedBindings = {
      ...baseBindings(),
      useViewer: () => ({ viewer: { name: 'u1', displayName: 'Ada Lovelace' } }),
      usePluginMount: () => mount,
      usePlatformFetch: () => async () => new Response(null),
      useProjectFetch: () => async () => new Response(null),
      useSessionChange: () => {},
    };

    function Probe() {
      const { viewer } = useViewer();
      const pluginMount = usePluginMount();
      return (
        <>
          <span data-testid="viewer">{viewer?.displayName}</span>
          <span data-testid="base">{pluginMount?.basePath}</span>
        </>
      );
    }

    renderWith(bindings, <Probe />);
    expect(screen.getByTestId('viewer').textContent).toBe('Ada Lovelace');
    expect(screen.getByTestId('base').textContent).toBe('/customers/projects/p1/plugins/metal');
  });

  it('return the host fetches and pass the project through', async () => {
    const platformFetch = vi.fn<PluginPlatformFetch>(async () => new Response('platform'));
    const projectFetch = vi.fn<PluginProjectFetch>(async () => new Response('project'));
    let platform: PluginPlatformFetch | undefined;
    let project: PluginProjectFetch | undefined;

    function Probe() {
      platform = usePlatformFetch();
      project = useProjectFetch();
      return null;
    }

    renderWith(
      {
        ...baseBindings(),
        usePlatformFetch: () => platformFetch,
        useProjectFetch: () => projectFetch,
      },
      <Probe />
    );

    await platform?.('/apis/resourcemanager.miloapis.com/v1alpha1/projects');
    await project?.('p1', '/api/v1/namespaces/default/configmaps', { method: 'GET' });
    expect(platformFetch).toHaveBeenCalledWith(
      '/apis/resourcemanager.miloapis.com/v1alpha1/projects'
    );
    expect(projectFetch).toHaveBeenCalledWith('p1', '/api/v1/namespaces/default/configmaps', {
      method: 'GET',
    });
  });

  it('pass the session listener to the host', () => {
    let emit: PluginSessionListener | undefined;
    const useSessionChangeBinding = vi.fn((listener: PluginSessionListener) => {
      emit = listener;
    });
    const seen: PluginSessionEvent[] = [];

    function Probe() {
      const [last, setLast] = useState('none');
      useSessionChange((event) => {
        seen.push(event);
        setLast(event.type);
      });
      return <span data-testid="last">{last}</span>;
    }

    renderWith({ ...baseBindings(), useSessionChange: useSessionChangeBinding }, <Probe />);
    act(() => emit?.({ type: 'changed', previous: 'u1', current: 'u2' }));

    expect(seen).toEqual([{ type: 'changed', previous: 'u1', current: 'u2' }]);
    expect(screen.getByTestId('last').textContent).toBe('changed');
  });

  it.each([
    ['useViewer', () => useViewer()],
    ['usePluginMount', () => usePluginMount()],
    ['usePlatformFetch', () => usePlatformFetch()],
    ['useProjectFetch', () => useProjectFetch()],
    ['useSessionChange', () => useSessionChange(() => {})],
  ])('%s throws on a host that does not provide it', (name, callHook) => {
    function Probe() {
      callHook();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderWith(baseBindings(), <Probe />)).toThrow(
      `${name}() is not provided by this portal host.`
    );
    spy.mockRestore();
  });

  it('still throws the provider error outside the host provider', () => {
    function Probe() {
      useViewer();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/useViewer\(\) was called outside/);
    spy.mockRestore();
  });
});
