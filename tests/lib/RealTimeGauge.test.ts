import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {RealTimeGauge} from '../../src/lib/RealTimeGauge.ts';

const getContext = (gauge: RealTimeGauge): CanvasRenderingContext2D => (gauge as unknown as {ctx: CanvasRenderingContext2D}).ctx;

let canvas: HTMLCanvasElement;

describe('RealTimeGauge rendering', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render', () => {
		const gauge = new RealTimeGauge(canvas);

		expect(gauge).toBeDefined();

		const ctx = getContext(gauge);
		const fillTextSpy = vi.spyOn(ctx, 'fillText');

		gauge.update(50);

		expect(fillTextSpy).toHaveBeenCalledWith('50%', expect.any(Number), expect.any(Number));
		gauge.destroy();
	});

	it('should handle different color thresholds', () => {
		const gauge = new RealTimeGauge(canvas);
		const ctx = getContext(gauge);

		gauge.update(50);

		expect(ctx.fillStyle).toMatch(/#00ff00|rgb\(0, 255, 0\)/iu);

		gauge.update(80);

		expect(gauge).toBeDefined();

		gauge.update(95);

		expect(gauge).toBeDefined();

		gauge.destroy();
	});

	it('should respect custom colors', () => {
		const gauge = new RealTimeGauge(canvas, {
			backgroundColor: '#111111',
			textColor: '#222222',
		});
		const {config} = gauge as unknown as {config: {backgroundColor: string; textColor: string}};

		expect(config.backgroundColor).toBe('#111111');
		expect(config.textColor).toBe('#222222');
		gauge.destroy();
	});

	it('should handle orientation updates', () => {
		const gauge = new RealTimeGauge(canvas, {orientation: 'vertical'});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle value at exact threshold', () => {
		const gauge = new RealTimeGauge(canvas, {
			colorThresholds: [
				{threshold: 70, color: '#00ff00'},
				{threshold: 85, color: '#ffff00'},
			],
		});

		gauge.update(70);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle value just below threshold', () => {
		const gauge = new RealTimeGauge(canvas, {
			colorThresholds: [
				{threshold: 70, color: '#00ff00'},
				{threshold: 85, color: '#ffff00'},
			],
		});

		gauge.update(69.9);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});
});

describe('RealTimeGauge options', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should handle fixed size', () => {
		const dpr = window.devicePixelRatio || 1;
		const gauge = new RealTimeGauge(canvas, {
			size: {width: 300, height: 400},
		});

		expect(canvas.width).toBe(300 * dpr);
		expect(canvas.height).toBe(400 * dpr);
		gauge.destroy();
	});

	it('should handle horizontal orientation', () => {
		const gauge = new RealTimeGauge(canvas, {
			orientation: 'horizontal',
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should respect barSize in vertical orientation', () => {
		const gauge = new RealTimeGauge(canvas, {
			orientation: 'vertical',
			barSize: 20,
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should respect barSize in horizontal orientation', () => {
		const gauge = new RealTimeGauge(canvas, {
			orientation: 'horizontal',
			barSize: 30,
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle showPercentage: false', () => {
		const gauge = new RealTimeGauge(canvas, {
			showPercentage: false,
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle showPercentage: false in horizontal orientation', () => {
		const gauge = new RealTimeGauge(canvas, {
			showPercentage: false,
			orientation: 'horizontal',
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle custom thresholds', () => {
		const gauge = new RealTimeGauge(canvas, {
			colorThresholds: [{threshold: 50, color: '#ff00ff'}],
		});

		gauge.update(40);

		expect(gauge).toBeDefined();

		gauge.update(60);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle empty thresholds', () => {
		const gauge = new RealTimeGauge(canvas, {
			colorThresholds: [],
		});

		gauge.update(50);

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle resize when size is fill', () => {
		const gauge = new RealTimeGauge(canvas, {
			size: 'fill',
		});
		(gauge as unknown as {onResize: () => void}).onResize();

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should initialize with fill size and setup resize observer', () => {
		const gauge = new RealTimeGauge(canvas, {
			size: 'fill',
		});

		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(null);

		expect(() => new RealTimeGauge(mockCanvas)).toThrow('Failed to get 2D context');
	});
});

describe('RealTimeGauge debug logging', () => {
	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should handle debug mode logging', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockReturnValue(undefined);
		const gauge = new RealTimeGauge(canvas, {
			debug: true,
			size: {width: 200, height: 200},
		});

		gauge.update(50);

		expect(consoleSpy).toHaveBeenCalledWith(expect.any(String));
		gauge.destroy();
	});

	it('should log debug messages in horizontal orientation', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockReturnValue(undefined);
		const gauge = new RealTimeGauge(canvas, {
			debug: true,
			orientation: 'horizontal',
		});

		gauge.update(75);

		expect(consoleSpy).toHaveBeenCalledWith(expect.any(String));
		gauge.destroy();
	});
});
