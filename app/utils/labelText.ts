// openFDA gives each label section as one long run of text, with the section's own
// heading at the front and every sub-section, cross-reference and table squashed
// into it. These helpers turn that back into something a person can read.

export interface Paragraph {
	/** A sub-section number ("5.1") or a Drug Facts lead ("Allergy alert"), shown in bold. */
	lead: string | null;
	text: string;
}

export interface CleanSection {
	/** For a boxed warning, the warning's own title in sentence case, e.g. "Bleeding risk". */
	headline: string | null;
	paragraphs: Paragraph[];
}

export interface Segment {
	text: string;
	/** A cross-reference like "[see Warnings and Precautions (5.1)]", shown quieter. */
	ref: boolean;
	/** Matches the "find in this label" term. */
	match: boolean;
}

// Marks a paragraph break while the text is worked on. A private-use character,
// because \s matches the real paragraph separator and would collapse it.
const BREAK = '\uE000';

/** Paragraphs longer than this are split between sentences. */
const MAX_PARAGRAPH = 650;

const ABBREVIATIONS = new Set(['e.g.', 'i.e.', 'vs.', 'etc.', 'approx.', 'dr.', 'no.', 'fig.', 'min.', 'max.', 'u.s.']);
const ACRONYMS = new Set(['ACE', 'ADHD', 'CNS', 'COPD', 'HIV', 'INR', 'MAOI', 'MAOIS', 'NSAID', 'NSAIDS', 'QT', 'SSRI', 'SSRIS']);

function collapse(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

/** "BLEEDING RISK" reads as "Bleeding risk", keeping acronyms like NSAID. */
export function headlineCase(caps: string): string {
	const words = caps
		.split(' ')
		.filter(Boolean)
		.map((word) => (ACRONYMS.has(word.replace(/[^A-Z]/g, '')) ? word : word.toLowerCase()));
	const text = words.join(' ');
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Takes the leading all-caps words of a boxed warning ("WARNING: BLEEDING RISK
 * Warfarin can...") as its title. Returns the title and the text after it.
 */
export function boxedHeadline(text: string): { headline: string | null; caps: string | null; rest: string } {
	const none = { headline: null, caps: null, rest: text };
	const start = /^\s*(?:boxed warning\s*:?\s*)?warnings?\s*:\s*/i.exec(text);
	if (!start) return none;
	const words = text.slice(start[0].length).split(' ');
	let taken = 0;
	while (taken < words.length) {
		const word = words[taken] ?? '';
		if (!/[A-Z]/.test(word) || word !== word.toUpperCase()) break;
		taken++;
	}
	// Some old labels are in capitals throughout. Then there's no title to pull out.
	if (taken === 0 || taken > 12) return none;
	const caps = words.slice(0, taken).join(' ').replace(/[.:;,]+$/, '');
	return { headline: headlineCase(caps), caps, rest: words.slice(taken).join(' ').trim() };
}

/**
 * Removes the section heading the text starts with ("5 WARNINGS AND PRECAUTIONS",
 * "Directions"), since the page shows its own. Returns the rest and the section
 * number, if there was one.
 */
export function stripHeading(text: string, heading: RegExp): { rest: string; number: string | null } {
	const re = new RegExp(`^\\s*(?:(\\d{1,2}(?:\\.\\d{1,2})?)\\.?\\s+)?(?:${heading.source})\\b\\s*:?\\s*`, 'i');
	const match = re.exec(text);
	if (!match) return { rest: text, number: null };
	const rest = text.slice(match[0].length);
	if (!rest) return { rest: text, number: null };
	return { rest: rest.charAt(0).toUpperCase() + rest.slice(1), number: match[1] ?? null };
}

/** Splits between sentences, without breaking after "e.g." or "U.S.". */
export function splitSentences(text: string): string[] {
	const sentences: string[] = [];
	// A sentence ends at a full stop, or at the "( 5.5 )" reference labels put after one.
	const boundary = /(?:[.!?]|\(\s*\d{1,2}(?:\.\d{1,2})?(?:\s*,\s*\d{1,2}(?:\.\d{1,2})?)*\s*\))\s+(?=[A-Z])/g;
	let start = 0;
	for (const match of text.matchAll(boundary)) {
		const end = match.index + match[0].trimEnd().length;
		const lastWord = (text.slice(start, end).split(' ').at(-1) ?? '').toLowerCase().replace(/^[([]+/, '');
		// "U.S." and single initials like "S." end in a capital letter before the dot.
		if (ABBREVIATIONS.has(lastWord) || /^[a-z]\.$/.test(lastWord)) continue;
		sentences.push(text.slice(start, end).trim());
		start = match.index + match[0].length;
	}
	const tail = text.slice(start).trim();
	if (tail) sentences.push(tail);
	return sentences;
}

/** Groups sentences into paragraphs of a readable length. */
export function chunk(text: string, max = MAX_PARAGRAPH): string[] {
	if (text.length <= max) return [text];
	const chunks: string[] = [];
	let current = '';
	for (const sentence of splitSentences(text)) {
		if (current && current.length + sentence.length + 1 > max) {
			chunks.push(current);
			current = sentence;
		} else {
			current = current ? `${current} ${sentence}` : sentence;
		}
	}
	if (current) chunks.push(current);
	return chunks;
}

// Drug Facts labels run their warnings together: "...aspirin. Stomach bleeding
// warning: The chance is higher...". A short phrase ending in "warning:" or
// "alert:" starts a new paragraph.
const ALERT = /(?<=^|[.!?)\]]\s)([A-Z][a-z]+(?:[ -][a-z]+){0,4} (?:warning|alert)):\s*/g;

function splitAlerts(block: string): Paragraph[] {
	const parts: Paragraph[] = [];
	let last = 0;
	let lead: string | null = null;
	for (const match of block.matchAll(ALERT)) {
		const before = block.slice(last, match.index).trim();
		if (before) parts.push({ lead, text: before });
		lead = match[1] ?? null;
		last = match.index + match[0].length;
	}
	const tail = block.slice(last).trim();
	if (tail || lead) parts.push({ lead, text: tail });
	return parts;
}

function splitSubsections(block: string, number: string | null): Paragraph[] {
	// Only a top-level section ("5") has numbered sub-sections ("5.1", "5.2").
	if (!number || number.includes('.')) return [{ lead: null, text: block }];
	const re = new RegExp(`(?:^|\\s)(${number}\\.\\d{1,2})\\s+(?=[A-Z])`, 'g');
	const parts: Paragraph[] = [];
	let last = 0;
	let lead: string | null = null;
	for (const match of block.matchAll(re)) {
		const before = block.slice(last, match.index).trim();
		if (before) parts.push({ lead, text: before });
		lead = match[1] ?? null;
		last = match.index + match[0].length;
	}
	parts.push({ lead, text: block.slice(last).trim() });
	return parts;
}

export function cleanSection(raw: string, heading: RegExp, options: { boxed?: boolean } = {}): CleanSection {
	let text = collapse(raw.replace(/\n{2,}/g, ` ${BREAK} `));
	let headline: string | null = null;
	let number: string | null = null;

	if (options.boxed) {
		const boxed = boxedHeadline(stripHeading(text, heading).rest);
		headline = boxed.headline;
		text = boxed.rest || text;
		// Long boxed warnings repeat themselves under the same title. Start a new paragraph there.
		if (boxed.caps) {
			text = text.replace(new RegExp(`\\s*WARNINGS?:\\s*${escapeRegExp(boxed.caps)}\\.?\\s*`, 'g'), ` ${BREAK} `);
		}
	} else {
		({ rest: text, number } = stripHeading(text, heading));
	}

	const paragraphs: Paragraph[] = [];
	for (const block of text.split(BREAK).map((b) => b.trim()).filter(Boolean)) {
		for (const sub of splitSubsections(block, number)) {
			for (const part of splitAlerts(sub.text)) {
				const lead = part.lead ?? sub.lead;
				const pieces = part.text ? chunk(part.text) : [''];
				pieces.forEach((piece, i) => paragraphs.push({ lead: i === 0 ? lead : null, text: piece }));
			}
		}
	}
	// The label's highlights repeat the boxed warning in short. Once the full text is there, skip the copy.
	if (options.boxed && paragraphs.length > 1) {
		const full = paragraphs.filter((p) => !/^see full prescribing information for complete boxed warning/i.test(p.text));
		if (full.length > 0) return { headline, paragraphs: full };
	}
	return { headline, paragraphs };
}

// "[see Warnings and Precautions (5.1)]", "( 5.1 )", "(2.1, 5.4)" and "(see below)".
const REFERENCE = /\[\s*see [^\]]*\]|\(\s*(?:see [^)]*|\d{1,2}(?:\.\d{1,2})*(?:\s*,\s*\d{1,2}(?:\.\d{1,2})*)*)\s*\)/gi;

function escapeRegExp(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A find term needs two characters, so one letter doesn't light up the whole label. */
export function findPattern(find: string): RegExp | null {
	const term = find.trim();
	return term.length >= 2 ? new RegExp(escapeRegExp(term), 'gi') : null;
}

function splitOn(text: string, re: RegExp, mark: (part: string) => Segment, plain: (part: string) => Segment): Segment[] {
	const out: Segment[] = [];
	let last = 0;
	for (const match of text.matchAll(re)) {
		if (match.index > last) out.push(plain(text.slice(last, match.index)));
		out.push(mark(match[0]));
		last = match.index + match[0].length;
	}
	if (last < text.length) out.push(plain(text.slice(last)));
	return out;
}

/**
 * Splits text into plain runs, cross-references and find matches, so the page can
 * style them without putting label text into HTML.
 */
export function segmentText(text: string, find = ''): Segment[] {
	const refs = splitOn(
		text,
		REFERENCE,
		(part) => ({ text: part, ref: true, match: false }),
		(part) => ({ text: part, ref: false, match: false })
	);
	const pattern = findPattern(find);
	if (!pattern) return refs;
	return refs.flatMap((seg) =>
		splitOn(
			seg.text,
			pattern,
			(part) => ({ text: part, ref: seg.ref, match: true }),
			(part) => ({ text: part, ref: seg.ref, match: false })
		)
	);
}

export function countMatches(text: string, find: string): number {
	const pattern = findPattern(find);
	return pattern ? [...text.matchAll(pattern)].length : 0;
}
