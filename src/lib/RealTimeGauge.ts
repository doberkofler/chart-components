// cpu-gauge.ts

import {debugLog} from './logger.ts';

export type RealTimeGaugeOptions = {
	/**
	 * Fixed dimensions or 'fill' to match canvas element size
	 */
	size?: {width: number; height: number} | 'fill';
	/**
	 * Background color (default: #000000)
	 */
	backgroundColor?: string;
	/**
	 * Text color (default: #00ff00)
	 */
	textColor?: string;
	/**
	 * Color thresholds from low to high usage
	 * Default: [{threshold: 70, color: '#00ff00'}, {threshold: 85, color: '#ffff00'}, {threshold: 100, color: '#ff0000'}]
	 */
	colorThresholds?: {threshold: number; color: string}[];
	/**
	 * Bar orientation (default: 'vertical')
	 */
	orientation?: 'vertical' | 'horizontal';
	/**
	 * Bar height/width in pixels (default: auto-calculated)
	 */
	barSize?: number;
	/**
	 * Show percentage text (default: true)
	 */
	showPercentage?: boolean;
	/**
	 * Enable debug logging to console
	 */
	debug?: boolean;
};

// Kept for backward compatibility if needed, though we are refactoring
export type RealTimeGaugeConfig = RealTimeGaugeOptions & {canvas: HTMLCanvasElement};

type VerticalLayout = {
	barCount: number;
	barHeight: number;
	gapHeight: number;
	barAreaTop: number;
	textY: number;
};

type HorizontalLayout = {
	barCount: number;
	barWidth: number;
	gapWidth: number;
	barAreaLeft: number;
	textX: number;
};

const GAP_RATIO = 0.15;

export class RealTimeGauge {
	private readonly ctx: CanvasRenderingContext2D;
	private readonly canvas: HTMLCanvasElement;
	private readonly config: Required<Omit<RealTimeGaugeOptions, 'colorThresholds' | 'barSize'>> & {
		colorThresholds: {threshold: number; color: string}[];
		barSize: number | undefined;
	};
	private currentValue = 0;
	private resizeObserver?: ResizeObserver;

	/**
	 * @param canvas - Canvas element to render into
	 * @param options - Configuration options
	 */
	public constructor(canvas: HTMLCanvasElement, options: RealTimeGaugeOptions = {}) {
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Failed to get 2D context');
		}
		this.ctx = ctx;
		this.canvas = canvas;

		const defaultThresholds = [
			{threshold: 70, color: '#00ff00'},
			{threshold: 85, color: '#ffff00'},
			{threshold: 100, color: '#ff0000'},
		];

		this.config = {
			size: options.size ?? 'fill',
			backgroundColor: options.backgroundColor ?? '#000000',
			textColor: options.textColor ?? '#00ff00',
			colorThresholds: options.colorThresholds ?? defaultThresholds,
			orientation: options.orientation ?? 'vertical',
			barSize: options.barSize,
			showPercentage: options.showPercentage ?? true,
			debug: options.debug ?? false,
		};

		this.config.colorThresholds.sort((a, b) => a.threshold - b.threshold);

		this.setupCanvas();
		this.render();
	}

	private setupCanvas(): void {
		if (this.config.size === 'fill') {
			/* istanbul ignore next -- callback is hard to test */
			this.resizeObserver = new ResizeObserver(
				/* istanbul ignore next */ () => {
					this.onResize();
				},
			);
			this.resizeObserver.observe(this.canvas);
		} else {
			this.canvas.width = this.config.size.width;
			this.canvas.height = this.config.size.height;
		}
		this.updateCanvasSize();
	}

	/* istanbul ignore next */
	private onResize(): void {
		this.updateCanvasSize();
		this.render();
	}

	/* istanbul ignore next */
	private updateCanvasSize(): void {
		const dpr = window.devicePixelRatio || 1;
		if (this.config.debug) {
			debugLog(`║ RealTimeGauge.updateCanvasSize() dpr=${dpr}`);
		}
		if (this.config.size === 'fill') {
			const rect = this.canvas.getBoundingClientRect();
			this.canvas.width = rect.width * dpr;
			this.canvas.height = rect.height * dpr;
			if (this.config.debug) {
				debugLog(`║   size='fill', rect=${rect.width}x${rect.height}, canvas=${this.canvas.width}x${this.canvas.height}`);
			}
		} else {
			this.canvas.width = this.config.size.width * dpr;
			this.canvas.height = this.config.size.height * dpr;
			if (this.config.debug) {
				debugLog(`║   size=fixed, config=${this.config.size.width}x${this.config.size.height}, canvas=${this.canvas.width}x${this.canvas.height}`);
			}
		}
		this.ctx.scale(dpr, dpr);
	}

	/**
	 * Update with single value (0-100)
	 * @param value - CPU usage percentage
	 */
	public update(value: number): void {
		this.currentValue = Math.max(0, Math.min(100, value));
		this.render();
	}

	private getColorForValue(value: number): string {
		const thresholds = this.config.colorThresholds;

		for (const threshold of thresholds) {
			if (value <= threshold.threshold) {
				return threshold.color;
			}
		}
		/* v8 ignore next */
		return thresholds.at(-1)?.color ?? '#ff0000';
	}

	private render(): void {
		const {width, height} = this.canvas;
		const {ctx} = this;

		ctx.fillStyle = this.config.backgroundColor;
		ctx.fillRect(0, 0, width, height);

		if (this.config.orientation === 'vertical') {
			this.renderVertical(width, height);
		} else {
			this.renderHorizontal(width, height);
		}
	}

	private calculateVerticalLayout(height: number): VerticalLayout {
		let barCount = 10; // Default for auto-size
		const textHeight = this.config.showPercentage ? height * 0.15 : 0;
		const availableHeight = height - textHeight;

		if (this.config.barSize === undefined) {
			// Auto-calculate bar size to fill height
			const totalBarUnit = barCount + (barCount - 1) * GAP_RATIO;
			const barUnit = availableHeight / totalBarUnit;
			return {
				barCount,
				barHeight: barUnit,
				gapHeight: barUnit * GAP_RATIO,
				barAreaTop: 0,
				textY: availableHeight + textHeight / 2,
			};
		}

		// Fixed bar size: Calculate barCount to fill height
		const barHeight = this.config.barSize;
		const gapHeight = barHeight * GAP_RATIO;

		// available = count * bar + (count - 1) * gap
		// available = count * (bar + gap) - gap
		// available + gap = count * (bar + gap)
		// count = (available + gap) / (bar + gap)
		barCount = Math.floor((availableHeight + gapHeight) / (barHeight + gapHeight));
		barCount = Math.max(1, barCount); // Ensure at least 1 bar

		const totalBarsHeight = barCount * barHeight + (barCount - 1) * gapHeight;
		const remainingSpace = height - totalBarsHeight - textHeight;

		// Center the stack of bars in the available space
		const barAreaTop = remainingSpace / 2;
		return {
			barCount,
			barHeight,
			gapHeight,
			barAreaTop,
			textY: barAreaTop + totalBarsHeight + textHeight / 2,
		};
	}

	private logVerticalLayout(width: number, height: number, layout: VerticalLayout): void {
		const barWidth = width * 0.7;
		const barX = (width - barWidth) / 2;

		debugLog('╔══════════════════════════════════════════════════════════');
		debugLog('║ RealTimeGauge.renderVertical()');
		debugLog(`║ canvas width=${width}, height=${height}`);
		debugLog(`║ barCount=${layout.barCount} (Calculated), gapRatio=${GAP_RATIO}`);
		debugLog(`║ barWidth=${barWidth.toFixed(2)}, barX=${barX.toFixed(2)}`);
		debugLog(`║ barSize (config)=${this.config.barSize}`);
		debugLog(`║ Calculated: barHeight=${layout.barHeight.toFixed(2)}, gapHeight=${layout.gapHeight.toFixed(2)}`);
		debugLog(`║ barAreaTop=${layout.barAreaTop.toFixed(2)}, textY=${layout.textY.toFixed(2)}`);
		debugLog(`║ showPercentage=${this.config.showPercentage}`);
	}

	private renderVertical(width: number, height: number): void {
		const {ctx} = this;
		const barWidth = width * 0.7;
		const barX = (width - barWidth) / 2;
		const layout = this.calculateVerticalLayout(height);

		if (this.config.debug) {
			this.logVerticalLayout(width, height, layout);
		}

		const fillRatio = this.currentValue / 100;
		const barsToFill = fillRatio * layout.barCount;

		for (let i = 0; i < layout.barCount; i++) {
			const barIndex = layout.barCount - 1 - i;
			const y = layout.barAreaTop + i * (layout.barHeight + layout.gapHeight);

			if (this.config.debug) {
				debugLog(`║   [${i}] barIndex=${barIndex}, y=${y.toFixed(2)}, fill=${barIndex < barsToFill}`);
			}

			if (barIndex < barsToFill) {
				const barValue = ((barIndex + 1) / layout.barCount) * 100;
				ctx.fillStyle = this.getColorForValue(barValue);
				ctx.fillRect(barX, y, barWidth, layout.barHeight);
			}
		}

		if (this.config.debug) {
			debugLog('╚══════════════════════════════════════════════════════════');
		}

		if (this.config.showPercentage) {
			this.drawPercentageText(width, height, width / 2, layout.textY);
		}
	}

	private calculateHorizontalLayout(width: number): HorizontalLayout {
		let barCount = 10; // Default for auto-size
		const textWidth = this.config.showPercentage ? width * 0.2 : 0;
		const availableWidth = width - textWidth;

		if (this.config.barSize === undefined) {
			// Auto-calculate bar size to fill width
			const totalBarUnit = barCount + (barCount - 1) * GAP_RATIO;
			const barUnit = availableWidth / totalBarUnit;
			return {
				barCount,
				barWidth: barUnit,
				gapWidth: barUnit * GAP_RATIO,
				barAreaLeft: 0,
				textX: availableWidth + textWidth / 2,
			};
		}

		// Fixed bar size
		const barWidth = this.config.barSize;
		const gapWidth = barWidth * GAP_RATIO;

		// Calculate max bars that fit
		barCount = Math.floor((availableWidth + gapWidth) / (barWidth + gapWidth));
		barCount = Math.max(1, barCount);

		const totalBarsWidth = barCount * barWidth + (barCount - 1) * gapWidth;
		const remainingSpace = width - totalBarsWidth - textWidth;

		const barAreaLeft = remainingSpace / 2;
		return {
			barCount,
			barWidth,
			gapWidth,
			barAreaLeft,
			textX: barAreaLeft + totalBarsWidth + textWidth / 2,
		};
	}

	private logHorizontalLayout(width: number, height: number, layout: HorizontalLayout): void {
		const barHeight = height * 0.7;
		const barY = (height - barHeight) / 2;

		debugLog('╔══════════════════════════════════════════════════════════');
		debugLog('║ RealTimeGauge.renderHorizontal()');
		debugLog(`║ canvas width=${width}, height=${height}`);
		debugLog(`║ barCount=${layout.barCount} (Calculated), gapRatio=${GAP_RATIO}`);
		debugLog(`║ barHeight=${barHeight.toFixed(2)}, barY=${barY.toFixed(2)}`);
		debugLog(`║ barSize (config)=${this.config.barSize}`);
		debugLog(`║ Calculated: barWidth=${layout.barWidth.toFixed(2)}, gapWidth=${layout.gapWidth.toFixed(2)}`);
		debugLog(`║ barAreaLeft=${layout.barAreaLeft.toFixed(2)}, textX=${layout.textX.toFixed(2)}`);
	}

	private renderHorizontal(width: number, height: number): void {
		const {ctx} = this;
		const barHeight = height * 0.7;
		const barY = (height - barHeight) / 2;
		const layout = this.calculateHorizontalLayout(width);

		if (this.config.debug) {
			this.logHorizontalLayout(width, height, layout);
		}

		const fillRatio = this.currentValue / 100;
		const barsToFill = fillRatio * layout.barCount;

		for (let i = 0; i < layout.barCount; i++) {
			const x = layout.barAreaLeft + i * (layout.barWidth + layout.gapWidth);

			if (this.config.debug) {
				debugLog(`║   [${i}] x=${x.toFixed(2)}, fill=${i < barsToFill}`);
			}

			if (i < barsToFill) {
				const barValue = ((i + 1) / layout.barCount) * 100;
				ctx.fillStyle = this.getColorForValue(barValue);
				ctx.fillRect(x, barY, layout.barWidth, barHeight);
			}
		}

		if (this.config.debug) {
			debugLog('╚══════════════════════════════════════════════════════════');
		}

		if (this.config.showPercentage) {
			this.drawPercentageText(width, height, layout.textX, height / 2);
		}
	}

	private drawPercentageText(width: number, height: number, x: number, y: number): void {
		const {ctx} = this;
		const fontSize = Math.min(width, height) * 0.15;

		ctx.fillStyle = this.config.textColor;
		ctx.font = `bold ${fontSize}px monospace`;
		ctx.textAlign = this.config.orientation === 'vertical' ? 'center' : 'left';
		ctx.textBaseline = 'middle';

		ctx.fillText(`${Math.round(this.currentValue)}%`, x, y);
	}

	public destroy(): void {
		this.resizeObserver?.disconnect();
	}
}
