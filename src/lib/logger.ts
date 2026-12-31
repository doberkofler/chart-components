const log = (...args: readonly unknown[]): void => {
	console.log(...args);
};

const warn = (...args: readonly unknown[]): void => {
	console.warn(...args);
};

export {log as debugLog, warn as warnLog};
