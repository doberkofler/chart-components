import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {HistoryChart} from '../../src/lib/HistoryChart.ts';

const getContext = (history: HistoryChart): CanvasRenderingContext2D => (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;

let canvas: HTMLCanvasElement;

describe('HistoryChart rendering', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '400px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render grid', () => {
		const history = new HistoryChart(canvas);

		expect(history).toBeDefined();

		const ctx = getContext(history);
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		(history as unknown as {render: () => void}).render();

		expect(strokeSpy).toHaveBeenCalledWith();
		history.destroy();
	});

	it('should draw lines when data is provided', () => {
		const history = new HistoryChart(canvas, {lineColors: ['#ff0000']});
		const ctx = getContext(history);
		const lineToSpy = vi.spyOn(ctx, 'lineTo');

		history.update({timestamp: 1000, value: 10});
		history.update({timestamp: 1001, value: 20});

		expect(lineToSpy).toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
		expect(ctx.strokeStyle).toBe('#ff0000');
		history.destroy();
	});

	it('should support multi-cpu data', () => {
		const history = new HistoryChart(canvas, {
			lineColors: ['#00ff00', '#0000ff'],
		});
		const ctx = getContext(history);
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		history.updateMulti({timestamp: 1000, values: [10, 20]});
		history.updateMulti({timestamp: 1001, values: [15, 25]});

		expect(strokeSpy).toHaveBeenCalledWith();
		history.destroy();
	});

	it('should update with single data point', () => {
		const history = new HistoryChart(canvas);
		const ctx = getContext(history);
		const renderSpy = vi.spyOn(ctx, 'fillRect');

		history.update({timestamp: 1000, value: 50});

		expect(renderSpy).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), expect.any(Number), expect.any(Number));
		history.destroy();
	});

	it('should render grid lines', () => {
		const history = new HistoryChart(canvas, {
			gridColor: '#ff0000',
		});
		const ctx = getContext(history);
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		history.updateMulti({timestamp: 1000, values: [10, 20]});
		history.updateMulti({timestamp: 1001, values: [15, 25]});

		expect(strokeSpy).toHaveBeenCalledWith();
		history.destroy();
	});

	it('should handle multi-cpu data points with single data point values', () => {
		const history = new HistoryChart(canvas);
		const ctx = getContext(history);
		const lineToSpy = vi.spyOn(ctx, 'lineTo');

		history.updateMulti({timestamp: 1000, values: [10]});
		history.updateMulti({timestamp: 1001, values: [20]});

		expect(lineToSpy).toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
		history.destroy();
	});
});

describe('HistoryChart configuration', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '400px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should respect maxPoints', () => {
		const history = new HistoryChart(canvas, {maxPoints: 2});

		history.update({timestamp: 1000, value: 10});
		history.update({timestamp: 1001, value: 20});
		history.update({timestamp: 1002, value: 30});

		const {dataPoints} = history as unknown as {dataPoints: {timestamp: number}[]};

		expect(dataPoints).toHaveLength(2);
		expect(dataPoints[0]?.timestamp).toBe(1001);
		expect(dataPoints[1]?.timestamp).toBe(1002);
		history.destroy();
	});

	it('should handle fixed size', () => {
		const dpr = window.devicePixelRatio || 1;
		const history = new HistoryChart(canvas, {
			size: {width: 500, height: 300},
		});

		expect(canvas.width).toBe(500 * dpr);
		expect(canvas.height).toBe(300 * dpr);
		history.destroy();
	});

	it('should handle resize when size is fill', () => {
		const history = new HistoryChart(canvas, {
			size: 'fill',
		});
		(history as unknown as {onResize: () => void}).onResize();

		expect(history).toBeDefined();
		history.destroy();
	});

	it('should handle debug mode logging', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockReturnValue(undefined);
		const history = new HistoryChart(canvas, {debug: true});

		history.update({timestamp: 1000, value: 50});

		expect(consoleSpy).toHaveBeenCalledWith(expect.any(String));
		history.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(null);

		expect(() => new HistoryChart(mockCanvas)).toThrow('Failed to get 2D context');
	});
});
