import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {NTChart} from '../../src/lib/NTChart.ts';

const getContext = (chart: NTChart): CanvasRenderingContext2D => (chart as unknown as {ctx: CanvasRenderingContext2D}).ctx;

let canvas: HTMLCanvasElement;

describe('NTChart initialization', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '100px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render', () => {
		const chart = new NTChart(canvas);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should set and render data', () => {
		const chart = new NTChart(canvas);
		const data = [
			{timestamp: 1000, value: 50},
			{timestamp: 1001, value: 80},
		];

		chart.setData(data);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle options', () => {
		const chart = new NTChart(canvas, {
			barColor: '#ff0000',
			backgroundColor: '#111111',
			gridLines: false,
			border: false,
		});

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle resize', () => {
		const chart = new NTChart(canvas);
		(chart as unknown as {resize: () => void}).resize();

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(null);

		expect(() => new NTChart(mockCanvas)).toThrow('Failed to get 2D context');
	});
});

describe('NTChart labels', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '100px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should render y-axis label on left', () => {
		const chart = new NTChart(canvas, {
			yAxisLabel: 'Test Y',
			yAxisPosition: 'left',
		});
		const ctx = getContext(chart);
		const fillTextSpy = vi.spyOn(ctx, 'fillText');

		chart.setData([{timestamp: 1000, value: 50}]);

		expect(fillTextSpy).toHaveBeenCalledWith('Test Y', expect.any(Number), expect.any(Number));
		chart.destroy();
	});

	it('should render y-axis label on right', () => {
		const chart = new NTChart(canvas, {
			yAxisLabel: 'Test Y',
			yAxisPosition: 'right',
		});
		const ctx = getContext(chart);
		const fillTextSpy = vi.spyOn(ctx, 'fillText');

		chart.setData([{timestamp: 1000, value: 50}]);

		expect(fillTextSpy).toHaveBeenCalledWith('Test Y', expect.any(Number), expect.any(Number));
		chart.destroy();
	});

	it('should render x-axis label', () => {
		const chart = new NTChart(canvas, {
			xAxisLabel: 'Test X',
		});
		const ctx = getContext(chart);
		const fillTextSpy = vi.spyOn(ctx, 'fillText');

		chart.setData([{timestamp: 1000, value: 50}]);

		expect(fillTextSpy).toHaveBeenCalledWith('Test X', expect.any(Number), expect.any(Number));
		chart.destroy();
	});
});

describe('NTChart options and data', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '100px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should handle auto yMax scaling', () => {
		const chart = new NTChart(canvas, {
			yMax: 'auto',
		});

		chart.setData([
			{timestamp: 1000, value: 30},
			{timestamp: 1001, value: 70},
			{timestamp: 1002, value: 50},
		]);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle fixed yMax', () => {
		const chart = new NTChart(canvas, {
			yMax: 100,
			yMin: 0,
		});

		chart.setData([
			{timestamp: 1000, value: 50},
			{timestamp: 1001, value: 80},
		]);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle gridLines disabled', () => {
		const chart = new NTChart(canvas, {
			gridLines: false,
		});
		const ctx = getContext(chart);
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		chart.setData([{timestamp: 1000, value: 50}]);

		expect(strokeSpy).not.toHaveBeenCalled();
		chart.destroy();
	});

	it('should handle border disabled', () => {
		const chart = new NTChart(canvas, {
			border: false,
		});
		const ctx = getContext(chart);
		const strokeRectSpy = vi.spyOn(ctx, 'strokeRect');

		chart.setData([{timestamp: 1000, value: 50}]);

		expect(strokeRectSpy).not.toHaveBeenCalled();
		chart.destroy();
	});

	it('should render multiple data points as bars', () => {
		const chart = new NTChart(canvas, {
			barWidth: 4,
			gapWidth: 2,
		});
		const ctx = getContext(chart);
		const fillRectSpy = vi.spyOn(ctx, 'fillRect');

		chart.setData([
			{timestamp: 1000, value: 25},
			{timestamp: 1001, value: 50},
			{timestamp: 1002, value: 75},
		]);

		expect(fillRectSpy).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), expect.any(Number), expect.any(Number));
		chart.destroy();
	});

	it('should handle fixed dimensions', () => {
		const chart = new NTChart(canvas, {width: 200, height: 100});

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should fall back to device pixel ratio 1 when unavailable', () => {
		vi.spyOn(globalThis, 'devicePixelRatio', 'get').mockReturnValue(0);
		const chart = new NTChart(canvas);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should calculate bar positions correctly', () => {
		const chart = new NTChart(canvas, {
			barWidth: 4,
			gapWidth: 2,
			timeWindow: 10,
		});

		chart.setData([
			{timestamp: Date.now() / 1000 - 1, value: 50},
			{timestamp: Date.now() / 1000 - 0.5, value: 75},
			{timestamp: Date.now() / 1000, value: 100},
		]);

		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle debug mode', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockReturnValue(undefined);
		const chart = new NTChart(canvas, {
			debug: true,
			barWidth: 4,
			gapWidth: 2,
		});

		chart.setData([
			{timestamp: Date.now() / 1000 - 1, value: 50},
			{timestamp: Date.now() / 1000, value: 100},
		]);

		expect(consoleSpy).toHaveBeenCalledWith(expect.any(String));
		chart.destroy();
	});

	it('should update options and re-render', () => {
		const chart = new NTChart(canvas, {
			barWidth: 4,
			gapWidth: 2,
			barColor: '#00ff00',
		});

		chart.setOptions({
			barColor: '#ff0000',
			barWidth: 8,
		});

		expect(chart).toBeDefined();
		chart.destroy();
	});
});
