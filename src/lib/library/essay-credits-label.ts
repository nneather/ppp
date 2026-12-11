/**
 * Credit line for a contents row (essay / article / contained work):
 * `Virgil · trans. John Dryden`, `Plato · trans. Benjamin Jowett`, or just
 * `trans. Edward William Lane` when the piece has no recorded author.
 */
export function essayCreditsLabel(
	authorLabels: string[],
	translatorLabels: string[]
): string | null {
	const authors = authorLabels.map((s) => s.trim()).filter((s) => s.length > 0);
	const translators = translatorLabels.map((s) => s.trim()).filter((s) => s.length > 0);
	const authorPart = authors.length > 0 ? authors.join(', ') : null;
	let transPart: string | null = null;
	if (translators.length === 1) transPart = `trans. ${translators[0]}`;
	else if (translators.length === 2) transPart = `trans. ${translators[0]} and ${translators[1]}`;
	else if (translators.length > 2) {
		transPart = `trans. ${translators.slice(0, -1).join(', ')}, and ${translators[translators.length - 1]}`;
	}
	if (authorPart && transPart) return `${authorPart} · ${transPart}`;
	return authorPart ?? transPart;
}
