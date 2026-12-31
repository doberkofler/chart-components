import {describe, it, expect, vi, beforeEach, afterEach} from 'vitest';
import {StateManager} from '../../src/test-harness/state';
import {type ContainerSize, type DataPoint} from '../../src/test-harness/types';
import {NTChart} from '../../src/lib/NTChart.ts';
import {
	handleSizeInput,
	updateDataDisplay,
	addDataPoint,
	handleIntervalChange,
	handleDebugToggle,
	handleSettingsChange,
	handleNavClick,
	handleToggle,
	handleReset,
	type ResetHandlerContext,
} from '../../src/test-harness/event-handlers';

vi.mock(import('../../src/test-harness/chart-factory'), () => ({
	updateChart: vi.fn<(chart: unknown, point: DataPoint) => void>(),
}));

const createStateManager = (): StateManager => {
	localStorage.clear();
	return new StateManager();
};

const createResetContext = (stateManager: StateManager, size: ContainerSize | undefined): ResetHandlerContext => {
	vi.spyOn(stateManager, 'getContainerSize').mockReturnValue(size);
	vi.spyOn(stateManager, 'syncInputs');
	const toggleButton = document.createElement('button');
	toggleButton.textContent = 'Stop';
	return {
		stateManager,
		chartHost: document.createElement('div'),
		intervalInput: document.createElement('input'),
		settingsEditor: document.createElement('textarea'),
		dataDisplay: document.createElement('div'),
		toggleButton,
		stopDataLoop: vi.fn<() => void>(),
		initChart: vi.fn<() => void>(),
		data: [],
	};
};

describe('handleSizeInput', () => {
	it('should update container dimensions from inputs', () => {
		const stateManager = createStateManager();
		const setContainerSizeSpy = vi.spyOn(stateManager, 'setContainerSize');

		const chartHost = document.createElement('div');
		const widthInput = document.createElement('input');
		widthInput.value = '500px';
		const heightInput = document.createElement('input');
		heightInput.value = '400px';

		handleSizeInput(stateManager, chartHost, widthInput, heightInput);

		expect(chartHost.style.width).toBe('500px');
		expect(chartHost.style.height).toBe('400px');
		expect(setContainerSizeSpy).toHaveBeenCalledWith('cpu-gauge', {
			width: '500px',
			height: '400px',
			top: '',
			left: '',
		});
	});

	it('should handle empty width and height values', () => {
		const stateManager = createStateManager();

		const chartHost = document.createElement('div');
		chartHost.style.width = '300px';
		chartHost.style.height = '200px';
		const widthInput = document.createElement('input');
		widthInput.value = '';
		const heightInput = document.createElement('input');
		heightInput.value = '';

		handleSizeInput(stateManager, chartHost, widthInput, heightInput);

		expect(chartHost.style.width).toBe('300px');
		expect(chartHost.style.height).toBe('200px');
	});
});

describe('handleSettingsChange debug coverage', () => {
	it('should handle debug flag update', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'setChartSettings');
		const setGlobalDebugSpy = vi.spyOn(stateManager, 'setGlobalDebug');

		const settingsEditor = document.createElement('textarea');
		settingsEditor.value = '{"debug": false}';
		const globalDebugInput = document.createElement('input');
		globalDebugInput.checked = true;
		const initChart = vi.fn<() => void>();

		handleSettingsChange(stateManager, settingsEditor, globalDebugInput, initChart);

		expect(setGlobalDebugSpy).toHaveBeenCalledWith(false);
		expect(globalDebugInput.checked).toBe(false);
	});
});

describe('handleReset with manual loop control', () => {
	it('should stop data loop and reset button text', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'resetToDefaults');
		const context = createResetContext(stateManager, undefined);

		handleReset(context);

		expect(context.stopDataLoop).toHaveBeenCalledWith();
		expect(context.toggleButton.textContent).toBe('Start');
	});

	it('should stop data loop and reset minimal UI state', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'resetToDefaults');
		const context = createResetContext(stateManager, undefined);

		handleReset(context);

		expect(context.stopDataLoop).toHaveBeenCalledWith();
		expect(context.toggleButton.textContent).toBe('Start');
	});
});

describe('updateDataDisplay edge cases', () => {
	it('should format and display data point', () => {
		const dataDisplay = document.createElement('div');
		const point: DataPoint = {timestamp: 1_700_000_000, value: 42.5};

		updateDataDisplay(point, dataDisplay);

		expect(dataDisplay.innerHTML).toContain('42.5%');
	});
});

describe('addDataPoint', () => {
	it('should add data point and update chart', () => {
		const data: DataPoint[] = [];
		const dataDisplay = document.createElement('div');
		const currentChart = undefined;

		const result = addDataPoint(data, currentChart, dataDisplay);

		expect(result).toBeDefined();
		expect(result.value).toBeGreaterThanOrEqual(0);
		expect(result.value).toBeLessThanOrEqual(100);
	});

	it('should shift data when length exceeds 120', () => {
		const data: DataPoint[] = Array.from({length: 120}, (_, i) => ({timestamp: i, value: i}));
		const dataDisplay = document.createElement('div');
		const currentChart = undefined;

		addDataPoint(data, currentChart, dataDisplay);

		expect(data).toHaveLength(120);
		expect(data[0]?.timestamp).toBe(1);
	});

	it('should update chart when currentChart is provided', async () => {
		const {updateChart} = await import('../../src/test-harness/chart-factory');
		const data: DataPoint[] = [];
		const dataDisplay = document.createElement('div');
		const currentChart = new NTChart(document.createElement('canvas'));

		addDataPoint(data, currentChart, dataDisplay);

		expect(updateChart).toHaveBeenCalledWith(currentChart, expect.objectContaining({timestamp: expect.any(Number), value: expect.any(Number)}));
		currentChart.destroy();
	});
});

describe('handleIntervalChange', () => {
	it('should update interval and restart loop', () => {
		const stateManager = createStateManager();
		const setIntervalSpy = vi.spyOn(stateManager, 'setInterval');

		const intervalInput = document.createElement('input');
		intervalInput.value = '500';
		const startDataLoop = vi.fn<() => ReturnType<typeof setInterval> | undefined>();

		handleIntervalChange(stateManager, intervalInput, startDataLoop);

		expect(setIntervalSpy).toHaveBeenCalledWith(500);
		expect(startDataLoop).toHaveBeenCalledWith();
	});

	it('should fallback to state interval when input is not a number', () => {
		const stateManager = createStateManager();
		const setIntervalSpy = vi.spyOn(stateManager, 'setInterval');

		const intervalInput = document.createElement('input');
		intervalInput.value = 'invalid';
		const startDataLoop = vi.fn<() => ReturnType<typeof setInterval> | undefined>();

		handleIntervalChange(stateManager, intervalInput, startDataLoop);

		expect(setIntervalSpy).toHaveBeenCalledWith(1000);
		expect(startDataLoop).toHaveBeenCalledWith();
	});
});

describe('handleDebugToggle', () => {
	it('should update debug state and reinit chart', () => {
		const stateManager = createStateManager();
		const setGlobalDebugSpy = vi.spyOn(stateManager, 'setGlobalDebug');

		const globalDebugInput = document.createElement('input');
		globalDebugInput.checked = true;
		const settingsEditor = document.createElement('textarea');
		const initChart = vi.fn<() => void>();

		handleDebugToggle(stateManager, globalDebugInput, settingsEditor, initChart);

		expect(setGlobalDebugSpy).toHaveBeenCalledWith(true);
		expect(initChart).toHaveBeenCalledWith();
	});
});

describe('handleSettingsChange', () => {
	it('should parse and apply settings', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'setChartSettings');
		vi.spyOn(stateManager, 'setGlobalDebug');

		const settingsEditor = document.createElement('textarea');
		settingsEditor.value = '{"backgroundColor": "#ff0000"}';
		const initChart = vi.fn<() => void>();

		handleSettingsChange(stateManager, settingsEditor, undefined, initChart);

		expect(settingsEditor.style.borderColor).not.toBe('#444');
	});

	it('should update debug input when settings contain debug flag', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'setChartSettings');
		const setGlobalDebugSpy = vi.spyOn(stateManager, 'setGlobalDebug');

		const settingsEditor = document.createElement('textarea');
		settingsEditor.value = '{"debug": true}';
		const globalDebugInput = document.createElement('input');
		const initChart = vi.fn<() => void>();

		handleSettingsChange(stateManager, settingsEditor, globalDebugInput, initChart);

		expect(setGlobalDebugSpy).toHaveBeenCalledWith(true);
		expect(globalDebugInput.checked).toBe(true);
	});

	it('should handle invalid JSON gracefully', () => {
		const stateManager = createStateManager();
		vi.spyOn(stateManager, 'setChartSettings');
		vi.spyOn(stateManager, 'setGlobalDebug');

		const settingsEditor = document.createElement('textarea');
		settingsEditor.value = 'invalid json{';
		const initChart = vi.fn<() => void>();

		handleSettingsChange(stateManager, settingsEditor, undefined, initChart);

		expect(settingsEditor.style.borderColor).toBe('var(--error-color)');
	});
});

describe('handleNavClick', () => {
	beforeEach(() => {
		const navItem1 = document.createElement('button');
		navItem1.className = 'nav-item active';
		navItem1.dataset['chart'] = 'cpu-gauge';
		document.body.append(navItem1);

		const navItem2 = document.createElement('button');
		navItem2.className = 'nav-item';
		navItem2.dataset['chart'] = 'nt-chart';
		document.body.append(navItem2);
	});

	it('should switch chart type and update active classes', () => {
		const stateManager = createStateManager();
		const setActiveChartTypeSpy = vi.spyOn(stateManager, 'setActiveChartType');

		const settingsEditor = document.createElement('textarea');
		const initChart = vi.fn<() => void>();

		const target = document.createElement('button');
		target.dataset['chart'] = 'nt-chart';
		const event = {currentTarget: target} as unknown as Event;

		handleNavClick(event, stateManager, settingsEditor, initChart);

		expect(setActiveChartTypeSpy).toHaveBeenCalledWith('nt-chart');
		expect(initChart).toHaveBeenCalledWith();
	});

	it('should ignore non-button event targets', () => {
		const stateManager = createStateManager();
		const setActiveChartTypeSpy = vi.spyOn(stateManager, 'setActiveChartType');

		const settingsEditor = document.createElement('textarea');
		const initChart = vi.fn<() => void>();

		const target = document.createElement('div');
		const event = {currentTarget: target} as unknown as Event;

		handleNavClick(event, stateManager, settingsEditor, initChart);

		expect(setActiveChartTypeSpy).not.toHaveBeenCalled();
		expect(initChart).not.toHaveBeenCalled();
	});

	it('should not switch chart type when dataset chart is undefined', () => {
		const stateManager = createStateManager();
		const setActiveChartTypeSpy = vi.spyOn(stateManager, 'setActiveChartType');

		const settingsEditor = document.createElement('textarea');
		const initChart = vi.fn<() => void>();

		const target = document.createElement('button');
		const event = {currentTarget: target} as unknown as Event;

		handleNavClick(event, stateManager, settingsEditor, initChart);

		expect(setActiveChartTypeSpy).not.toHaveBeenCalled();
		expect(initChart).not.toHaveBeenCalled();
	});
});

describe('handleToggle secondary', () => {
	it('should handle missing intervalId', () => {
		const stateManager = createStateManager();
		const toggleButton = document.createElement('button');
		const dataDisplay = document.createElement('div');
		const startDataLoop = vi.fn<() => ReturnType<typeof setInterval> | undefined>();
		const stopDataLoop = vi.fn<() => void>();
		const newIntervalId = setInterval(() => undefined, 1000);
		startDataLoop.mockReturnValue(newIntervalId);

		const result = handleToggle(stateManager, {
			toggleButton,
			dataDisplay,
			intervalId: undefined,
			startDataLoop,
			stopDataLoop,
		});

		expect(result).toBe(newIntervalId);
		clearInterval(newIntervalId);
	});
});

describe('handleToggle', () => {
	it('should start loop when not running and return new interval id', () => {
		const stateManager = createStateManager();
		const toggleButton = document.createElement('button');
		toggleButton.textContent = 'Start';
		const dataDisplay = document.createElement('div');
		const mockIntervalId = setInterval(() => undefined, 1000);
		const startDataLoop = vi.fn<() => ReturnType<typeof setInterval> | undefined>();
		startDataLoop.mockReturnValue(mockIntervalId);
		const stopDataLoop = vi.fn<() => void>();

		const result = handleToggle(stateManager, {
			toggleButton,
			dataDisplay,
			intervalId: undefined,
			startDataLoop,
			stopDataLoop,
		});

		expect(startDataLoop).toHaveBeenCalledWith();
		expect(toggleButton.textContent).toBe('Stop');
		expect(result).toBe(mockIntervalId);
		clearInterval(mockIntervalId);
	});

	it('should stop loop when running and return undefined', () => {
		const stateManager = createStateManager();
		const toggleButton = document.createElement('button');
		toggleButton.textContent = 'Stop';
		const dataDisplay = document.createElement('div');
		dataDisplay.innerHTML = '<span>test</span>';
		const startDataLoop = vi.fn<() => ReturnType<typeof setInterval> | undefined>();
		const stopDataLoop = vi.fn<() => void>();
		const intervalId = setInterval(() => undefined, 1000);

		const result = handleToggle(stateManager, {
			toggleButton,
			dataDisplay,
			intervalId,
			startDataLoop,
			stopDataLoop,
		});

		expect(stopDataLoop).toHaveBeenCalledWith();
		expect(toggleButton.textContent).toBe('Start');
		expect(dataDisplay.innerHTML).toContain('data-placeholder');
		expect(result).toBeUndefined();
		clearInterval(intervalId);
	});
});

describe('handleReset', () => {
	beforeEach(() => {
		const navItem1 = document.createElement('button');
		navItem1.className = 'nav-item';
		navItem1.dataset['chart'] = 'cpu-gauge';
		document.body.append(navItem1);

		const navItem2 = document.createElement('button');
		navItem2.className = 'nav-item';
		navItem2.dataset['chart'] = 'nt-chart';
		document.body.append(navItem2);

		const widthInput = document.createElement('input');
		widthInput.id = 'container-width';
		document.body.append(widthInput);

		const heightInput = document.createElement('input');
		heightInput.id = 'container-height';
		document.body.append(heightInput);

		const globalDebugInput = document.createElement('input');
		globalDebugInput.id = 'global-debug';
		document.body.append(globalDebugInput);
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('should reset state to defaults', () => {
		const stateManager = createStateManager();
		const resetToDefaultsSpy = vi.spyOn(stateManager, 'resetToDefaults');
		const context = createResetContext(stateManager, {width: '400px', height: '300px', top: '0px', left: '0px'});
		context.data = [{timestamp: 1_234_567_890, value: 50}];

		handleReset(context);

		expect(resetToDefaultsSpy).toHaveBeenCalledWith();
		expect(context.stopDataLoop).toHaveBeenCalledWith();
		expect(context.initChart).toHaveBeenCalledWith();
		expect(context.data).toHaveLength(0);
		expect(context.toggleButton.textContent).toBe('Start');
	});

	it('should handle missing container size gracefully', () => {
		const stateManager = createStateManager();
		const resetToDefaultsSpy = vi.spyOn(stateManager, 'resetToDefaults');
		const context = createResetContext(stateManager, undefined);
		context.chartHost.style.width = '500px';
		context.chartHost.style.height = '400px';

		handleReset(context);

		expect(resetToDefaultsSpy).toHaveBeenCalledWith();
		expect(context.chartHost.style.width).toBe('500px');
		expect(context.chartHost.style.height).toBe('400px');
	});
});
