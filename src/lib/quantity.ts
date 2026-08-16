const vulgarFractions: Record<string, number> = {
	'⅛': 1 / 8,
	'¼': 1 / 4,
	'⅓': 1 / 3,
	'⅜': 3 / 8,
	'½': 1 / 2,
	'⅝': 5 / 8,
	'⅔': 2 / 3,
	'¾': 3 / 4,
	'⅞': 7 / 8
};

function parseQuantity(value: string) {
	const normalized = value.trim().replace(',', '.');
	if (/^\d+(?:\.\d+)?$/.test(normalized)) return Number(normalized);

	const fraction = normalized.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
	if (fraction) {
		const denominator = Number(fraction[3]);
		if (!denominator) return null;
		return Number(fraction[1] ?? 0) + Number(fraction[2]) / denominator;
	}

	const vulgar = normalized.match(/^(\d+)?\s*([⅛¼⅓⅜½⅝⅔¾⅞])$/);
	if (vulgar) return Number(vulgar[1] ?? 0) + vulgarFractions[vulgar[2]];
	return null;
}

function formattedFraction(value: number) {
	const whole = Math.floor(value + 1e-8);
	const remainder = value - whole;
	const candidates = Object.entries(vulgarFractions);
	const match = candidates.find(([, fraction]) => Math.abs(remainder - fraction) < 0.015);
	if (!match) return null;
	return `${whole || ''}${match[0]}`;
}

export function scaleQuantity(value: string, factor: number, locale: string) {
	if (!value || factor === 1) return value;
	const parsed = parseQuantity(value);
	if (parsed === null) return value;
	const scaled = parsed * factor;
	if (Math.abs(scaled - Math.round(scaled)) < 0.001) return String(Math.round(scaled));
	return (
		formattedFraction(scaled) ??
		new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(scaled)
	);
}
