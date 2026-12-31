import {z} from 'zod';

import {type ChartInstance, type DataPoint, ChartTypeSchema} from './types';
import {type StateManager} from './state';
import {updateChart} from './chart-factory';

const SettingsSchema = z.record(z.string(), z.unknown());

export type ToggleHandlerControls = {
	toggleButton: HTMLButtonElement;
	dataDisplay: HTMLElement;
	intervalId: ReturnType<typeof setInterval> | undefined;
	startDataLoop: () => ReturnType<typeof setInterval> | undefined;
	stopDataLoop: () => void;
};

export type ResetHandlerContext = {
	stateManager: StateManager;
	chartHost: HTMLElement;
	intervalInput: HTMLInputElement;
	settingsEditor: HTMLTextAreaElement;
	dataDisplay: HTMLElement;
	toggleButton: HTMLButtonElement;
	stopDataLoop: () => void;
	initChart: () => void;
	data: DataPoint[];
};

/**
 * Updates container dimensions from width/height input fields
 * Persists changes to state and localStorage
 *
 * @param stateManager - The state manager instance
 * @param chartHost - The chart container element
 * @param widthInput - Input element for width value
 * @param heightInput - Input element for height value
 */
export const handleSizeInput = (stateManager: StateManager, chartHost: HTMLElement, widthInput: HTMLInputElement, heightInput: HTMLInputElement): void => {
	const w = widthInput.value.trim();
	const h = heightInput.value.trim();

	if (w) {
		chartHost.style.width = w;
	}
	if (h) {
		chartHost.style.height = h;
	}

	stateManager.setContainerSize(stateManager.activeChartType, {
		width: chartHost.style.width,
		height: chartHost.style.height,
		top: chartHost.style.top,
		left: chartHost.style.left,
	});
};

/**
 * Updates the data display element with formatted timestamp and value
 *
 * @param point - The data point to display
 * @param dataDisplay - The display element to update
 */
export const updateDataDisplay = (point: DataPoint, dataDisplay: HTMLElement): void => {
	const date = new Date(point.timestamp * 1000);
	const timeStr = date.toLocaleTimeString('en-US', {hour12: false});
	const valueStr = point.value.toFixed(1);

	dataDisplay.innerHTML = `
		<div class="data-value">
			<span class="data-timestamp">${timeStr}</span>
			<span class="data-number">${valueStr}%</span>
		</div>
	`;
};

/**
 * Generates a new random data point and updates all displays and charts
 *
 * @param data - The data array to append to
 * @param currentChart - The currently active chart instance
 * @param dataDisplay - The element to display data values
 * @returns The newly created data point
 */
export const addDataPoint = (data: DataPoint[], currentChart: ChartInstance | undefined, dataDisplay: HTMLElement): DataPoint => {
	const now = Date.now() / 1000;
	const value = Math.random() * 100;
	const point = {timestamp: now, value};
	data.push(point);

	if (data.length > 120) {
		data.shift();
	}

	updateDataDisplay(point, dataDisplay);

	if (currentChart) {
		updateChart(currentChart, point);
	}

	return point;
};

/**
 * Updates the data update interval from input and restarts the data loop
 *
 * @param stateManager - The state manager instance
 * @param intervalInput - Input element for interval value
 * @param startDataLoop - Function to restart the data loop
 */
export const handleIntervalChange = (
	stateManager: StateManager,
	intervalInput: HTMLInputElement,
	startDataLoop: () => ReturnType<typeof setInterval> | undefined,
): void => {
	const parsed = Number.parseInt(intervalInput.value, 10) || stateManager.state.interval;
	stateManager.setInterval(parsed);
	startDataLoop();
};

/**
 * Updates the global debug flag from checkbox
 * Also updates the current chart settings to reflect the change in JSON view
 *
 * @param stateManager - The state manager instance
 * @param globalDebugInput - Checkbox for debug mode
 * @param settingsEditor - Textarea displaying settings as JSON
 * @param initChart - Function to reinitialize the chart
 */
export const handleDebugToggle = (
	stateManager: StateManager,
	globalDebugInput: HTMLInputElement,
	settingsEditor: HTMLTextAreaElement,
	initChart: () => void,
): void => {
	stateManager.setGlobalDebug(globalDebugInput.checked);

	const currentSettings = stateManager.getChartSettings(stateManager.activeChartType);
	currentSettings['debug'] = stateManager.globalDebug;
	settingsEditor.value = JSON.stringify(currentSettings, undefined, 2);

	initChart();
};

/**
 * Parses and applies settings from the JSON editor
 * Validates JSON and updates state accordingly
 *
 * @param stateManager - The state manager instance
 * @param settingsEditor - Textarea containing settings JSON
 * @param globalDebugInput - Checkbox for debug mode
 * @param initChart - Function to reinitialize the chart
 */
export const handleSettingsChange = (
	stateManager: StateManager,
	settingsEditor: HTMLTextAreaElement,
	globalDebugInput: HTMLInputElement | undefined,
	initChart: () => void,
): void => {
	try {
		const newSettings = SettingsSchema.parse(JSON.parse(settingsEditor.value));
		stateManager.setChartSettings(stateManager.activeChartType, newSettings);

		const {debug} = newSettings;
		if (typeof debug === 'boolean' && globalDebugInput) {
			stateManager.setGlobalDebug(debug);
			globalDebugInput.checked = debug;
		}

		initChart();
		settingsEditor.style.borderColor = '#444';
	} catch {
		settingsEditor.style.borderColor = 'var(--error-color)';
	}
};

/**
 * Handles navigation item clicks to switch between chart types
 *
 * @param event - The click event
 * @param stateManager - The state manager instance
 * @param settingsEditor - Textarea displaying settings as JSON
 * @param initChart - Function to reinitialize the chart
 */
export const handleNavClick = (event: Event, stateManager: StateManager, settingsEditor: HTMLTextAreaElement, initChart: () => void): void => {
	const target = event.currentTarget;
	if (!(target instanceof HTMLButtonElement)) {
		return;
	}

	const chartType = ChartTypeSchema.safeParse(target.dataset['chart']);
	if (chartType.success) {
		for (const item of document.querySelectorAll('.nav-item')) {
			item.classList.remove('active');
		}
		target.classList.add('active');
		stateManager.setActiveChartType(chartType.data);

		settingsEditor.value = JSON.stringify(stateManager.getChartSettings(chartType.data), undefined, 2);

		initChart();
	}
};

/**
 * Toggles the data update loop between running and stopped
 *
 * @param _stateManager - The state manager instance (unused)
 * @param controls - Toggle controls and loop callbacks
 * @returns The new interval ID or undefined
 */
export const handleToggle = (_stateManager: StateManager, controls: ToggleHandlerControls): ReturnType<typeof setInterval> | undefined => {
	const {toggleButton, dataDisplay, intervalId, startDataLoop, stopDataLoop} = controls;

	if (intervalId !== undefined) {
		stopDataLoop();
		toggleButton.textContent = 'Start';
		dataDisplay.innerHTML = '<span class="data-placeholder">No data yet</span>';
		return undefined;
	}
	const newIntervalId = startDataLoop();
	toggleButton.textContent = 'Stop';
	return newIntervalId;
};

/**
 * Resets all configuration to defaults
 * Clears localStorage, resets state, and reinitializes the UI
 *
 * @param context - DOM elements, state manager, callbacks and data array
 */
export const handleReset = (context: ResetHandlerContext): void => {
	const {stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data} = context;

	stopDataLoop();
	data.length = 0;

	stateManager.resetToDefaults();

	intervalInput.value = stateManager.interval.toString();
	settingsEditor.value = JSON.stringify(stateManager.getChartSettings(stateManager.activeChartType), undefined, 2);

	const defaultSize = stateManager.getContainerSize(stateManager.activeChartType);
	if (defaultSize) {
		chartHost.style.width = defaultSize.width;
		chartHost.style.height = defaultSize.height;
		chartHost.style.top = defaultSize.top;
		chartHost.style.left = defaultSize.left;
	}

	dataDisplay.innerHTML = '<span class="data-placeholder">No data yet</span>';
	toggleButton.textContent = 'Start';

	for (const element of document.querySelectorAll<HTMLElement>('.nav-item')) {
		element.classList.toggle('active', element.dataset['chart'] === stateManager.activeChartType);
	}

	stateManager.syncInputs({
		widthInput: document.querySelector('#container-width'),
		heightInput: document.querySelector('#container-height'),
		globalDebugInput: document.querySelector('#global-debug'),
	});

	initChart();
};
