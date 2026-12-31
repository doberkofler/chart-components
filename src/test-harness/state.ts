import {warnLog} from '../lib/logger.ts';
import {type AppState, type ContainerSize, type ChartType, AppStateSchema} from './types';
import {DEFAULT_INTERVAL, MIN_CONTAINER_SIZE, DEFAULT_SETTINGS, DEFAULT_CONTAINER_SIZES, STORAGE_KEY} from './constants.ts';

/**
 * Callback type for state change notifications
 */
export type StateChangeCallback = (state: Readonly<AppState>) => void;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const createDefaultState = (): AppState => ({
	activeChartType: 'cpu-gauge',
	interval: DEFAULT_INTERVAL,
	globalDebug: false,
	chartSettings: structuredClone(DEFAULT_SETTINGS),
	containerSizes: structuredClone(DEFAULT_CONTAINER_SIZES),
});

/**
 * Manages application state with localStorage persistence and Zod validation
 *
 * Provides load/save operations, input synchronization, and change notifications.
 * Falls back to defaults when parsing fails or no saved state exists.
 */
export class StateManager {
	private currentState: AppState;

	private readonly callbacks: Set<StateChangeCallback> = new Set<StateChangeCallback>();

	/**
	 * Creates a new StateManager instance
	 * Automatically loads state from localStorage or uses defaults
	 */
	public constructor() {
		this.currentState = StateManager.loadState();
	}

	/**
	 * Loads state from localStorage with Zod validation
	 * Falls back to defaults if parsing fails
	 *
	 * @returns The validated application state
	 */
	private static loadState(): AppState {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved !== null && saved !== '') {
			try {
				const parsed: unknown = JSON.parse(saved);
				const result = AppStateSchema.safeParse(parsed);
				if (result.success) {
					return result.data;
				}
			} catch {
				warnLog('Failed to parse saved state, using defaults');
			}
		}
		return createDefaultState();
	}

	/**
	 * Persists current state to localStorage
	 */
	public saveState(): void {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(this.currentState));
	}

	/**
	 * Synchronizes UI input controls with current state values
	 *
	 * @param inputs - Object containing references to input elements
	 * @param inputs.widthInput - Width input element
	 * @param inputs.heightInput - Height input element
	 * @param inputs.globalDebugInput - Global debug checkbox
	 */
	public syncInputs(inputs: {widthInput: HTMLInputElement | null; heightInput: HTMLInputElement | null; globalDebugInput: HTMLInputElement | null}): void {
		const {widthInput, heightInput, globalDebugInput} = inputs;
		const currentSize = this.currentState.containerSizes[this.currentState.activeChartType];
		if (currentSize) {
			if (widthInput) {
				widthInput.value = currentSize.width;
			}
			if (heightInput) {
				heightInput.value = currentSize.height;
			}
		}
		if (globalDebugInput) {
			globalDebugInput.checked = this.currentState.globalDebug;
		}
	}

	/**
	 * Gets the current application state (read-only)
	 *
	 * @returns The current application state
	 */
	public get state(): Readonly<AppState> {
		return this.currentState;
	}

	/**
	 * Gets the current active chart type
	 *
	 * @returns The active chart type
	 */
	public get activeChartType(): ChartType {
		return this.currentState.activeChartType;
	}

	/**
	 * Sets the active chart type and persists state
	 *
	 * @param chartType - The chart type to activate
	 */
	public setActiveChartType(chartType: ChartType): void {
		this.currentState.activeChartType = chartType;
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Gets the current update interval in milliseconds
	 *
	 * @returns The update interval in milliseconds
	 */
	public get interval(): number {
		return this.currentState.interval;
	}

	/**
	 * Sets the update interval with minimum constraint
	 *
	 * @param interval - New interval value in milliseconds
	 */
	public setInterval(interval: number): void {
		this.currentState.interval = Math.max(50, interval);
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Gets the global debug flag state
	 *
	 * @returns Whether debug mode is enabled
	 */
	public get globalDebug(): boolean {
		return this.currentState.globalDebug;
	}

	/**
	 * Sets the global debug flag
	 *
	 * @param debug - Whether debug mode is enabled
	 */
	public setGlobalDebug(debug: boolean): void {
		this.currentState.globalDebug = debug;
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Gets settings for a specific chart type
	 *
	 * @param chartType - The chart type to get settings for
	 * @returns The chart settings object
	 */
	public getChartSettings(chartType: string): Record<string, unknown> {
		const settings = this.currentState.chartSettings[chartType];
		if (isRecord(settings)) {
			return settings;
		}
		return {};
	}

	/**
	 * Sets settings for a specific chart type and persists state
	 *
	 * @param chartType - The chart type to update settings for
	 * @param settings - The new settings object
	 */
	public setChartSettings(chartType: string, settings: Record<string, unknown>): void {
		const existing = this.currentState.chartSettings[chartType];
		const base = isRecord(existing) ? existing : {};
		this.currentState.chartSettings[chartType] = {...base, ...settings};
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Gets container size for a specific chart type
	 *
	 * @param chartType - The chart type to get size for
	 * @returns The container size object
	 */
	public getContainerSize(chartType: string): ContainerSize | undefined {
		return this.currentState.containerSizes[chartType];
	}

	/**
	 * Sets container size for a specific chart type and persists state
	 *
	 * @param chartType - The chart type to update size for
	 * @param size - The new container size object
	 */
	public setContainerSize(chartType: string, size: ContainerSize): void {
		this.currentState.containerSizes[chartType] = size;
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Updates the current chart's container size from host element styles
	 *
	 * @param host - The host element to read styles from
	 */
	public updateCurrentContainerSizeFromHost(host: HTMLElement): void {
		const chartType = this.currentState.activeChartType;
		this.currentState.containerSizes[chartType] = {
			width: host.style.width,
			height: host.style.height,
			top: host.style.top,
			left: host.style.left,
		};
		this.saveState();
		this.notifyChange();
	}

	/**
	 * Resets all state to defaults and clears localStorage
	 */
	public resetToDefaults(): void {
		localStorage.removeItem(STORAGE_KEY);
		this.currentState = createDefaultState();
		this.notifyChange();
	}

	/**
	 * Registers a listener to be notified on state changes
	 *
	 * @param listener - Function to call when state changes
	 * @returns An unsubscribe function
	 */
	public onChange(listener: StateChangeCallback): () => void {
		this.callbacks.add(listener);
		return () => {
			this.callbacks.delete(listener);
		};
	}

	/**
	 * Notifies all registered listeners of state change
	 */
	private notifyChange(): void {
		for (const listener of this.callbacks) {
			listener(this.currentState);
		}
	}

	/**
	 * Gets the minimum container size constant
	 *
	 * @returns The minimum container size in pixels
	 */
	public static get MIN_CONTAINER_SIZE(): number {
		return MIN_CONTAINER_SIZE;
	}
}
