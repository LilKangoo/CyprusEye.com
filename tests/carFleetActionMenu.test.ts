import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const source = fs.readFileSync(path.join(process.cwd(), 'admin/car-fleet-action-menu.js'), 'utf8');
const sandbox: Record<string, any> = {};
vm.runInNewContext(source, sandbox, { filename: 'admin/car-fleet-action-menu.js' });
const menuApi = sandbox.CarFleetActionMenu as any;

describe('Cars Fleet action menu collision positioning', () => {
  test('opens below a normal row when the complete menu fits', () => {
    const position = menuApi.calculateCollisionPosition({
      anchorRect: { left: 700, right: 736, top: 100, bottom: 136, width: 36, height: 36 },
      menuRect: { width: 184, height: 240 },
      viewportWidth: 1000,
      viewportHeight: 800,
    });
    expect(position.placement).toBe('bottom');
    expect(position.top).toBe(142);
    expect(position.left).toBe(552);
  });

  test('flips above the bottom row and remains completely in the viewport', () => {
    const position = menuApi.calculateCollisionPosition({
      anchorRect: { left: 700, right: 736, top: 740, bottom: 776, width: 36, height: 36 },
      menuRect: { width: 184, height: 240 },
      viewportWidth: 1000,
      viewportHeight: 800,
    });
    expect(position.placement).toBe('top');
    expect(position.top).toBe(494);
    expect(position.top).toBeGreaterThanOrEqual(8);
    expect(position.top + 240).toBeLessThanOrEqual(792);
  });

  test('clamps the menu at both horizontal viewport edges', () => {
    const left = menuApi.calculateCollisionPosition({
      anchorRect: { left: 2, right: 38, top: 100, bottom: 136, width: 36, height: 36 },
      menuRect: { width: 184, height: 200 },
      viewportWidth: 390,
      viewportHeight: 844,
      align: 'end',
    });
    const right = menuApi.calculateCollisionPosition({
      anchorRect: { left: 370, right: 406, top: 100, bottom: 136, width: 36, height: 36 },
      menuRect: { width: 184, height: 200 },
      viewportWidth: 390,
      viewportHeight: 844,
      align: 'start',
    });
    expect(left.left).toBe(8);
    expect(right.left).toBe(198);
  });

  test('constrains an unusually tall menu rather than placing it outside the viewport', () => {
    const position = menuApi.calculateCollisionPosition({
      anchorRect: { left: 200, right: 236, top: 390, bottom: 426, width: 36, height: 36 },
      menuRect: { width: 240, height: 1000 },
      viewportWidth: 430,
      viewportHeight: 932,
    });
    expect(position.maxHeight).toBeLessThan(1000);
    expect(position.top).toBeGreaterThanOrEqual(8);
    expect(position.clippedVertically).toBe(true);
  });
});

describe('Cars Fleet background refresh preserves the active action menu', () => {
  function pendingRefresh() {
    const adminSource = fs.readFileSync(path.join(process.cwd(), 'admin/admin.js'), 'utf8');
    const start = adminSource.indexOf('async function loadFleetData(options = {}) {');
    const end = adminSource.indexOf('\nfunction fleetBulkDefaultOperations(', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    let resolvePresentation!: (value: any) => void;
    let rejectPresentation!: (reason: Error) => void;
    let entered!: () => void;
    const requested = new Promise<void>(resolve => { entered = resolve; });
    const presentation = new Promise((resolve, reject) => {
      resolvePresentation = resolve; rejectPresentation = reject;
    });
    let menuOpen = false;
    const originalCars = [{ id: 'existing-offer' }];
    const state = { cars: originalCars, adminOrderRows: [{ offer_id: 'existing-offer' }] };
    const render = jest.fn();
    const tbody = { innerHTML: 'existing table' };
    const scope = {
      console: { log: jest.fn(), error: jest.fn() },
      ensureSupabase: () => ({ from: () => ({
        select: () => ({ order: async () => ({ data: [{ id: 'new-offer' }], error: null }) })
      }) }),
      fleetActionMenuController: { isOpen: () => menuOpen },
      fleetState: state,
      indexAdminOrderRows: jest.fn(),
      getCarRentalMulticityRepository: () => ({
        getFleetPresentationContext: () => { entered(); return presentation; }
      }),
      renderFleetData: render,
      markCarsLiveSyncError: jest.fn(),
      $: () => tbody,
      escapeHtml: (value: string) => value,
      showToast: jest.fn(),
    };
    const load = vm.runInNewContext(adminSource.slice(start, end) + '\nloadFleetData;', scope);
    return { load, requested, resolvePresentation, rejectPresentation, openMenu: () => { menuOpen = true; }, state, originalCars, render, tbody };
  }

  test('a menu opened during the second asynchronous read keeps its row and snapshot', async () => {
    const f = pendingRefresh();
    const running = f.load({ silent: true });
    await f.requested;
    f.openMenu();
    f.resolvePresentation({});
    await running;
    expect(f.state.cars).toBe(f.originalCars);
    expect(f.state.adminOrderRows).toEqual([{ offer_id: 'existing-offer' }]);
    expect(f.render).not.toHaveBeenCalled();
    expect(f.tbody.innerHTML).toBe('existing table');
  });

  test('a failed background read does not replace the table while its menu is open', async () => {
    const f = pendingRefresh();
    const running = f.load({ silent: true, deferWhenFleetMenuOpen: true });
    await f.requested;
    f.openMenu();
    f.rejectPresentation(new Error('offline'));
    await running;
    expect(f.state.cars).toBe(f.originalCars);
    expect(f.render).not.toHaveBeenCalled();
    expect(f.tbody.innerHTML).toBe('existing table');
  });
});
