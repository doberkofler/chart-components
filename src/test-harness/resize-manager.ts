import {debugLog} from '../lib/logger.ts';
import {type ContainerSize} from './types';
import {MIN_CONTAINER_SIZE} from './constants.ts';

/**
 * Direction in which a resize handle allows resizing
 */
export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

type ResizeVerticalOptions = {
	dy: number;
	adjustTop: boolean;
	minSize: number;
	startHeight: number;
	startTop: number;
	host: HTMLElement;
};

type ResizeHorizontalOptions = {
	dx: number;
	adjustLeft: boolean;
	minSize: number;
	startWidth: number;
	startLeft: number;
	host: HTMLElement;
};

type ResizeManagerState = {
	activeChartType: string;
	containerSizes: Record<string, ContainerSize>;
};

type ResizeAxis = {
	sign: 1 | -1;
	adjust: boolean;
};

type ResizeDirectionSpec = {
	vertical?: ResizeAxis;
	horizontal?: ResizeAxis;
};

type ResizeGeometry = {
	minSize: number;
	startWidth: number;
	startHeight: number;
	startLeft: number;
	startTop: number;
	host: HTMLElement;
};

const HANDLES: readonly ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

const RESIZE_DIRECTIONS: Readonly<Record<ResizeDirection, ResizeDirectionSpec>> = {
	n: {vertical: {sign: -1, adjust: true}},
	s: {vertical: {sign: 1, adjust: false}},
	e: {horizontal: {sign: 1, adjust: false}},
	w: {horizontal: {sign: -1, adjust: true}},
	ne: {vertical: {sign: -1, adjust: true}, horizontal: {sign: 1, adjust: false}},
	nw: {vertical: {sign: -1, adjust: true}, horizontal: {sign: -1, adjust: true}},
	se: {vertical: {sign: 1, adjust: false}, horizontal: {sign: 1, adjust: false}},
	sw: {vertical: {sign: 1, adjust: false}, horizontal: {sign: -1, adjust: true}},
};

/**
 * Resizes a container vertically based on handle position and drag delta
 *
 * @param options - Drag delta, handle behavior, geometry and host element
 */
export const resizeVertical = (options: ResizeVerticalOptions): void => {
	const {dy, adjustTop, minSize, startHeight, startTop, host} = options;
	const newHeight = startHeight + dy;
	if (newHeight >= minSize) {
		host.style.height = `${newHeight}px`;
		if (adjustTop) {
			host.style.top = `${startTop - dy}px`;
		}
	}
};

/**
 * Resizes a container horizontally based on handle position and drag delta
 *
 * @param options - Drag delta, handle behavior, geometry and host element
 */
export const resizeHorizontal = (options: ResizeHorizontalOptions): void => {
	const {dx, adjustLeft, minSize, startWidth, startLeft, host} = options;
	const newWidth = startWidth + dx;
	if (newWidth >= minSize) {
		host.style.width = `${newWidth}px`;
		if (adjustLeft) {
			host.style.left = `${startLeft - dx}px`;
		}
	}
};

const applyDirection = (direction: ResizeDirection, dx: number, dy: number, geometry: ResizeGeometry): void => {
	const {vertical, horizontal} = RESIZE_DIRECTIONS[direction];

	if (vertical) {
		resizeVertical({
			dy: vertical.sign * dy,
			adjustTop: vertical.adjust,
			minSize: geometry.minSize,
			startHeight: geometry.startHeight,
			startTop: geometry.startTop,
			host: geometry.host,
		});
	}
	if (horizontal) {
		resizeHorizontal({
			dx: horizontal.sign * dx,
			adjustLeft: horizontal.adjust,
			minSize: geometry.minSize,
			startWidth: geometry.startWidth,
			startLeft: geometry.startLeft,
			host: geometry.host,
		});
	}
};

/**
 * Sets up resize handles on a container element with 8-directional resizing
 * Creates visual handles, manages drag events, and persists size changes
 *
 * @param host - The container element to add resize handles to
 * @param getState - Function that returns current state for active chart type and container sizes
 * @param debug - Whether debug logging is enabled
 * @returns Cleanup function that removes event listeners and disconnect observers
 */
export const setupResizeHandles = (host: HTMLElement, getState: () => ResizeManagerState, debug: boolean): (() => void) => {
	let activeHandle: ResizeDirection | undefined;
	let startX = 0;
	let startY = 0;
	let startWidth = 0;
	let startHeight = 0;
	let startLeft = 0;
	let startTop = 0;

	const saveContainerSize = (): void => {
		const state = getState();
		state.containerSizes[state.activeChartType] = {
			width: host.style.width,
			height: host.style.height,
			top: host.style.top,
			left: host.style.left,
		};
	};

	const applyResize = (handle: ResizeDirection, dx: number, dy: number): void => {
		if (debug) {
			debugLog(`[Debug Resize] Handle: ${handle}, dx: ${dx}, dy: ${dy}`);
			debugLog(`[Debug Resize] Start: ${startWidth}x${startHeight} at (${startLeft}, ${startTop})`);
		}

		applyDirection(handle, dx, dy, {
			minSize: MIN_CONTAINER_SIZE,
			startWidth,
			startHeight,
			startLeft,
			startTop,
			host,
		});
	};

	const endResize = (): void => {
		if (activeHandle) {
			activeHandle = undefined;
			host.classList.remove('resizing');
			saveContainerSize();
		}
	};

	const onMouseMove = (event: MouseEvent): void => {
		if (activeHandle !== undefined) {
			applyResize(activeHandle, event.clientX - startX, event.clientY - startY);
		}
	};

	const onMouseUp = (): void => {
		endResize();
	};

	const registerHandle = (handle: ResizeDirection): void => {
		const element = document.createElement('div');
		element.className = `resize-handle resize-handle-${handle}`;
		element.dataset['handle'] = handle;
		host.append(element);

		element.addEventListener('mousedown', (event) => {
			event.preventDefault();
			event.stopPropagation();
			activeHandle = handle;
			startX = event.clientX;
			startY = event.clientY;
			startWidth = host.offsetWidth;
			startHeight = host.offsetHeight;
			startLeft = host.offsetLeft;
			startTop = host.offsetTop;
			host.classList.add('resizing');
		});
	};

	for (const handle of HANDLES) {
		registerHandle(handle);
	}

	document.addEventListener('mousemove', onMouseMove);
	document.addEventListener('mouseup', onMouseUp);

	const resizeObserver = new ResizeObserver(() => {
		if (!host.classList.contains('resizing')) {
			saveContainerSize();
		}
	});
	resizeObserver.observe(host);

	return () => {
		document.removeEventListener('mousemove', onMouseMove);
		document.removeEventListener('mouseup', onMouseUp);
		resizeObserver.disconnect();
		for (const element of host.querySelectorAll('.resize-handle')) {
			element.remove();
		}
	};
};
