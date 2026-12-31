import {describe, it, expect, vi} from 'vitest';
import {StateManager} from '../../src/test-harness/state';
import {AppStateSchema, type AppState} from '../../src/test-harness/types';

const getStoredState = (): AppState => {
	const raw = localStorage.getItem('cpu_chart_app_state');
	if (raw === null) {
		throw new Error('Missing stored state');
	}
	return AppStateSchema.parse(JSON.parse(raw));
};

const createStateManager = (): StateManager => {
	localStorage.clear();
	return new StateManager();
};

describe('StateManager constructor', () => {
	it('should initialize with default state when no localStorage data exists', () => {
		const stateManager = createStateManager();
		expect(stateManager.state.activeChartType).toBe('cpu-gauge');
		expect(stateManager.state.interval).toBe(1000);
		expect(stateManager.state.globalDebug).toBe(false);
		expect(stateManager.state.chartSettings).toBeDefined();
		expect(stateManager.state.containerSizes).toBeDefined();
	});

	it('should load state from localStorage when valid data exists', () => {
		const savedState: AppState = {
			activeChartType: 'nt-chart',
			interval: 500,
			globalDebug: true,
			chartSettings: {'nt-chart': {}},
			containerSizes: {
				'nt-chart': {
					width: '400px',
					height: '300px',
					top: '0px',
					left: '0px',
				},
			},
		};
		localStorage.setItem('cpu_chart_app_state', JSON.stringify(savedState));

		const manager = new StateManager();

		expect(manager.state.activeChartType).toBe('nt-chart');
		expect(manager.state.interval).toBe(500);
		expect(manager.state.globalDebug).toBe(true);
	});

	it('should fallback to defaults when localStorage data is invalid JSON', () => {
		localStorage.setItem('cpu_chart_app_state', 'invalid json{{{');

		const manager = new StateManager();

		expect(manager.state.activeChartType).toBe('cpu-gauge');
		expect(manager.state.interval).toBe(1000);
		expect(manager.state.globalDebug).toBe(false);
	});

	it('should fallback to defaults when localStorage data fails Zod validation', () => {
		localStorage.setItem(
			'cpu_chart_app_state',
			JSON.stringify({
				activeChartType: 'invalid-type',
				interval: -100,
				globalDebug: 'yes',
			}),
		);

		const manager = new StateManager();

		expect(manager.state.activeChartType).toBe('cpu-gauge');
		expect(manager.state.interval).toBe(1000);
		expect(manager.state.globalDebug).toBe(false);
	});
});

describe('StateManager saveState', () => {
	it('should persist state to localStorage', () => {
		const stateManager = createStateManager();
		stateManager.setInterval(2000);

		const saved = getStoredState();

		expect(saved.interval).toBe(2000);
	});
});

describe('StateManager syncInputs', () => {
	it('should update width and height inputs from current container size', () => {
		const stateManager = createStateManager();
		const widthInput = document.createElement('input');
		const heightInput = document.createElement('input');
		const globalDebugInput = document.createElement('input');

		stateManager.syncInputs({
			widthInput,
			heightInput,
			globalDebugInput,
		});

		expect(widthInput.value).toBe('400px');
		expect(heightInput.value).toBe('300px');
		expect(globalDebugInput.checked).toBe(false);
	});

	it('should handle null inputs gracefully', () => {
		const stateManager = createStateManager();
		expect(() => {
			stateManager.syncInputs({
				widthInput: null,
				heightInput: null,
				globalDebugInput: null,
			});
		}).not.toThrow();
	});

	it('should leave inputs unchanged when active chart type has no container size', () => {
		localStorage.setItem(
			'cpu_chart_app_state',
			JSON.stringify({
				activeChartType: 'cpu-gauge',
				interval: 1000,
				globalDebug: false,
				chartSettings: {},
				containerSizes: {},
			}),
		);
		const stateManager = new StateManager();
		const widthInput = document.createElement('input');
		widthInput.value = 'unchanged';

		stateManager.syncInputs({widthInput, heightInput: null, globalDebugInput: null});

		expect(widthInput.value).toBe('unchanged');
	});

	it('should update debug checkbox from state', () => {
		const stateManager = createStateManager();
		stateManager.setGlobalDebug(true);

		const globalDebugInput = document.createElement('input');

		stateManager.syncInputs({
			widthInput: null,
			heightInput: null,
			globalDebugInput,
		});

		expect(globalDebugInput.checked).toBe(true);
	});
});

describe('StateManager activeChartType', () => {
	it('should return current chart type', () => {
		const stateManager = createStateManager();
		expect(stateManager.activeChartType).toBe('cpu-gauge');
	});

	it('should set chart type and persist', () => {
		const stateManager = createStateManager();
		stateManager.setActiveChartType('nt-chart');

		expect(stateManager.activeChartType).toBe('nt-chart');

		const saved = getStoredState();

		expect(saved.activeChartType).toBe('nt-chart');
	});
});

describe('StateManager interval', () => {
	it('should return current interval', () => {
		const stateManager = createStateManager();
		expect(stateManager.interval).toBe(1000);
	});

	it('should set interval with minimum constraint', () => {
		const stateManager = createStateManager();
		stateManager.setInterval(-100);

		expect(stateManager.interval).toBe(50);

		stateManager.setInterval(2000);

		expect(stateManager.interval).toBe(2000);
	});
});

describe('StateManager globalDebug', () => {
	it('should return current debug state', () => {
		const stateManager = createStateManager();
		expect(stateManager.globalDebug).toBe(false);
	});

	it('should set debug state and persist', () => {
		const stateManager = createStateManager();
		stateManager.setGlobalDebug(true);

		expect(stateManager.globalDebug).toBe(true);

		const saved = getStoredState();

		expect(saved.globalDebug).toBe(true);
	});
});

describe('StateManager chart settings', () => {
	it('should return settings for existing chart type', () => {
		const stateManager = createStateManager();
		const settings = stateManager.getChartSettings('cpu-gauge');

		expect(settings).toBeDefined();
		expect(settings['backgroundColor']).toBe('#000000');
	});

	it('should return empty object for non-existent chart type', () => {
		const stateManager = createStateManager();
		const settings = stateManager.getChartSettings('non-existent');

		expect(settings).toStrictEqual({});
	});

	it('should return empty object for non-object settings value', () => {
		localStorage.setItem(
			'cpu_chart_app_state',
			JSON.stringify({
				activeChartType: 'cpu-gauge',
				interval: 1000,
				globalDebug: false,
				chartSettings: {'cpu-gauge': ['not-an-object']},
				containerSizes: {},
			}),
		);

		const manager = new StateManager();

		expect(manager.getChartSettings('cpu-gauge')).toStrictEqual({});
	});

	it('should update settings and persist (merged with defaults)', () => {
		const stateManager = createStateManager();
		const newSettings = {backgroundColor: '#ff0000', customOption: true};

		stateManager.setChartSettings('cpu-gauge', newSettings);

		const saved = getStoredState();

		expect(saved.chartSettings['cpu-gauge']).toMatchObject({backgroundColor: '#ff0000', customOption: true});
	});

	it('should create settings object when chart type does not exist', () => {
		const stateManager = createStateManager();
		const newSettings = {customOption: true};

		stateManager.setChartSettings('brand-new-chart-type', newSettings);

		const saved = getStoredState();

		expect(saved.chartSettings['brand-new-chart-type']).toBeDefined();
		expect(saved.chartSettings['brand-new-chart-type']).toMatchObject({customOption: true});
	});
});

describe('StateManager container sizes', () => {
	it('should return size for existing chart type', () => {
		const stateManager = createStateManager();
		const size = stateManager.getContainerSize('cpu-gauge');

		expect(size).toBeDefined();
		expect(size?.width).toBe('400px');
	});

	it('should return undefined for non-existent chart type', () => {
		const stateManager = createStateManager();
		const size = stateManager.getContainerSize('non-existent');

		expect(size).toBeUndefined();
	});

	it('should update container size and persist', () => {
		const stateManager = createStateManager();
		const newSize = {width: '500px', height: '400px', top: '0px', left: '0px'};

		stateManager.setContainerSize('cpu-gauge', newSize);

		const saved = getStoredState();

		expect(saved.containerSizes['cpu-gauge']).toStrictEqual(newSize);
	});
});

describe('StateManager resetToDefaults', () => {
	it('should clear localStorage', () => {
		const stateManager = createStateManager();
		stateManager.setInterval(5000);

		expect(localStorage.getItem('cpu_chart_app_state')).toBeDefined();

		stateManager.resetToDefaults();

		expect(localStorage.getItem('cpu_chart_app_state')).toBeNull();
	});

	it('should reset all state to defaults', () => {
		const stateManager = createStateManager();
		stateManager.setActiveChartType('nt-chart');
		stateManager.setInterval(500);
		stateManager.setGlobalDebug(true);

		stateManager.resetToDefaults();

		expect(stateManager.activeChartType).toBe('cpu-gauge');
		expect(stateManager.interval).toBe(1000);
		expect(stateManager.globalDebug).toBe(false);
	});
});

describe('StateManager onChange', () => {
	it('should register listener and return unsubscribe function', () => {
		const stateManager = createStateManager();
		const callback = vi.fn<(state: Readonly<AppState>) => void>();
		const unsubscribe = stateManager.onChange(callback);

		stateManager.setInterval(2000);

		expect(callback).toHaveBeenCalledWith(expect.objectContaining({interval: 2000}));

		callback.mockClear();
		unsubscribe();
		stateManager.setInterval(3000);

		expect(callback).not.toHaveBeenCalled();
	});

	it('should call listener with current state', () => {
		const stateManager = createStateManager();
		const callback = vi.fn<(state: Readonly<AppState>) => void>();

		stateManager.onChange(callback);
		stateManager.setActiveChartType('nt-chart');

		expect(callback).toHaveBeenCalledWith(stateManager.state);
	});
});

describe('StateManager updateCurrentContainerSizeFromHost', () => {
	it('should update container size from host element styles', () => {
		const stateManager = createStateManager();
		const host = document.createElement('div');
		host.style.width = '600px';
		host.style.height = '500px';
		host.style.top = '100px';
		host.style.left = '100px';

		stateManager.updateCurrentContainerSizeFromHost(host);

		const saved = getStoredState();

		expect(saved.containerSizes['cpu-gauge']).toStrictEqual({
			width: '600px',
			height: '500px',
			top: '100px',
			left: '100px',
		});
	});
});

describe('StateManager MIN_CONTAINER_SIZE', () => {
	it('should return 150', () => {
		expect(StateManager.MIN_CONTAINER_SIZE).toBe(150);
	});
});
