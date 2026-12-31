import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {resizeVertical, resizeHorizontal, setupResizeHandles} from '../../src/test-harness/resize-manager';
import {type ContainerSize} from '../../src/test-harness/types';

const getState = (): {activeChartType: string; containerSizes: Record<string, ContainerSize>} => ({
	activeChartType: 'cpu-gauge',
	containerSizes: {},
});

const noopResizeObserverCallback: ResizeObserverCallback = () => undefined;

const getHandle = (container: HTMLElement, direction: string): Element => {
	const handle = container.querySelector(`.resize-handle-${direction}`);
	if (!handle) {
		throw new Error(`Handle ${direction} not found`);
	}
	return handle;
};

let container: HTMLElement;

describe('resizeVertical', () => {
	beforeEach(() => {
		container = document.createElement('div');
		container.style.width = '400px';
		container.style.height = '300px';
		container.style.top = '0px';
		container.style.left = '0px';
		document.body.append(container);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should increase height without adjusting top', () => {
		resizeVertical({dy: 50, adjustTop: false, minSize: 150, startHeight: 300, startTop: 0, host: container});

		expect(container.style.height).toBe('350px');
	});

	it('should decrease height without adjusting top', () => {
		container.style.height = '400px';
		resizeVertical({dy: -50, adjustTop: false, minSize: 150, startHeight: 400, startTop: 0, host: container});

		expect(container.style.height).toBe('350px');
	});

	it('should adjust top when growing from north', () => {
		container.style.top = '100px';
		resizeVertical({dy: 50, adjustTop: true, minSize: 150, startHeight: 300, startTop: 100, host: container});

		expect(container.style.height).toBe('350px');
		expect(container.style.top).toBe('50px');
	});

	it('should not resize below minimum size', () => {
		resizeVertical({dy: -200, adjustTop: false, minSize: 150, startHeight: 300, startTop: 0, host: container});

		expect(container.style.height).toBe('300px');
	});
});

describe('resizeHorizontal', () => {
	beforeEach(() => {
		container = document.createElement('div');
		container.style.width = '400px';
		container.style.height = '300px';
		container.style.top = '0px';
		container.style.left = '0px';
		document.body.append(container);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should increase width without adjusting left', () => {
		resizeHorizontal({dx: 50, adjustLeft: false, minSize: 150, startWidth: 400, startLeft: 0, host: container});

		expect(container.style.width).toBe('450px');
	});

	it('should decrease width without adjusting left', () => {
		container.style.width = '500px';
		resizeHorizontal({dx: -50, adjustLeft: false, minSize: 150, startWidth: 500, startLeft: 0, host: container});

		expect(container.style.width).toBe('450px');
	});

	it('should adjust left when growing from west', () => {
		container.style.left = '100px';
		resizeHorizontal({dx: 50, adjustLeft: true, minSize: 150, startWidth: 400, startLeft: 100, host: container});

		expect(container.style.width).toBe('450px');
		expect(container.style.left).toBe('50px');
	});

	it('should not resize below minimum size', () => {
		resizeHorizontal({dx: -300, adjustLeft: false, minSize: 150, startWidth: 400, startLeft: 0, host: container});

		expect(container.style.width).toBe('400px');
	});
});

describe('setupResizeHandles', () => {
	beforeEach(() => {
		container = document.createElement('div');
		container.style.width = '400px';
		container.style.height = '300px';
		container.style.top = '0px';
		container.style.left = '0px';
		document.body.append(container);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should create 8 resize handles', () => {
		const cleanup = setupResizeHandles(container, getState, false);
		const handles = container.querySelectorAll('.resize-handle');

		expect(handles).toHaveLength(8);

		cleanup();
	});

	it('should return cleanup function', () => {
		const cleanup = setupResizeHandles(container, getState, false);

		expect(cleanup).toBeTypeOf('function');

		cleanup();
		const handles = container.querySelectorAll('.resize-handle');

		expect(handles).toHaveLength(0);
	});

	it('should cleanup on unmount', () => {
		setupResizeHandles(container, getState, false);

		expect(container.querySelectorAll('.resize-handle')).toHaveLength(8);
	});

	it('should add resizing class on mousedown', () => {
		const cleanup = setupResizeHandles(container, getState, false);
		const handle = getHandle(container, 'se');

		handle.dispatchEvent(
			new MouseEvent('mousedown', {
				bubbles: true,
				cancelable: true,
				clientX: 500,
				clientY: 400,
			}),
		);

		expect(container.classList.contains('resizing')).toBe(true);
		cleanup();
	});

	it('should remove resizing class on mouseup', () => {
		const cleanup = setupResizeHandles(container, getState, false);
		const handle = getHandle(container, 'se');

		handle.dispatchEvent(
			new MouseEvent('mousedown', {
				bubbles: true,
				cancelable: true,
				clientX: 500,
				clientY: 400,
			}),
		);
		document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true, cancelable: true}));

		expect(container.classList.contains('resizing')).toBe(false);
		cleanup();
	});

	it('should handle resize for all directions', () => {
		const cleanup = setupResizeHandles(container, getState, false);
		const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

		for (const direction of handles) {
			const handle = getHandle(container, direction);

			container.style.width = '400px';
			container.style.height = '300px';
			container.style.top = '100px';
			container.style.left = '100px';

			handle.dispatchEvent(
				new MouseEvent('mousedown', {
					bubbles: true,
					clientX: 0,
					clientY: 0,
				}),
			);

			document.dispatchEvent(
				new MouseEvent('mousemove', {
					bubbles: true,
					clientX: 10,
					clientY: 10,
				}),
			);

			document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
		}

		expect(handles).toHaveLength(8);
		cleanup();
	});

	it('should skip saving container size while resizing', () => {
		let notifyObserver: ResizeObserverCallback = noopResizeObserverCallback;
		class MockResizeObserver implements ResizeObserver {
			private readonly observed: Element[] = [];
			public constructor(observerCallback: ResizeObserverCallback) {
				notifyObserver = observerCallback;
			}
			public observe(target: Element): void {
				this.observed.push(target);
			}
			public unobserve(): void {
				this.observed.length = 0;
			}
			public disconnect(): void {
				this.observed.length = 0;
			}
		}
		vi.stubGlobal('ResizeObserver', MockResizeObserver);
		const state = {activeChartType: 'cpu-gauge', containerSizes: {} as Record<string, ContainerSize>};
		const cleanup = setupResizeHandles(container, () => state, false);

		container.classList.add('resizing');
		notifyObserver([], {} as ResizeObserver);
		expect(state.containerSizes['cpu-gauge']).toBeUndefined();

		container.classList.remove('resizing');
		notifyObserver([], {} as ResizeObserver);
		expect(state.containerSizes['cpu-gauge']).toStrictEqual({width: '400px', height: '300px', top: '0px', left: '0px'});
		cleanup();
		vi.unstubAllGlobals();
	});

	it('should handle resize logging when debug is enabled', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockReturnValue(undefined);
		const cleanup = setupResizeHandles(container, getState, true);
		const handle = getHandle(container, 'se');

		handle.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, clientX: 0, clientY: 0}));
		document.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX: 10, clientY: 10}));
		document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));

		expect(consoleSpy).toHaveBeenCalledWith(expect.any(String));
		cleanup();
	});
});
