import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { build, sourceRowsFromTextRows } from './buildImportRows.ts';
import { cellValueToText, readSheetTextRows } from './readLibrarySheet.ts';

const HEADER = [
	'Author',
	'Series',
	'Subject',
	'Title',
	'Col E',
	'Col F',
	'Col G',
	'Status',
	'Borrowed',
	'Notes'
];

async function makeWorkbookBuffer(): Promise<Buffer> {
	const wb = new ExcelJS.Workbook();
	wb.addWorksheet('Other').getCell('A1').value = 'ignored';
	const ws = wb.addWorksheet('Library');
	ws.addRow(HEADER);
	// Row 2: plain strings with padding, number in an unused column.
	ws.addRow([
		'  Zyxwv, Quentin  ',
		'ZZS',
		'CMT',
		' Testbook of Nowhere ',
		3,
		null,
		null,
		'Read',
		null,
		'Note A'
	]);
	// Row 3: rich-text title, hyperlink author, formula notes, boolean borrowed.
	ws.addRow([]);
	ws.getCell('A3').value = { text: 'Qwerty, Alma', hyperlink: 'https://example.com' };
	ws.getCell('C3').value = 'CMT';
	ws.getCell('D3').value = {
		richText: [{ text: 'Rich ' }, { font: { bold: true }, text: 'Title Volume' }]
	};
	ws.getCell('H3').value = 'unread';
	ws.getCell('I3').value = true;
	ws.getCell('J3').value = { formula: 'CONCAT("a","b")', result: 'ab' };
	// Row 4: wholly blank (kept so src_row keeps matching Excel row numbers).
	// Row 5: title only, date in notes column.
	ws.getCell('D5').value = 'Lonely Title Zzq';
	ws.getCell('J5').value = new Date(Date.UTC(2020, 0, 2));
	ws.getCell('J5').numFmt = 'm/d/yy';
	// Row 6: no title and no author → skipped.
	ws.getCell('C6').value = 'CMT';
	return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('cellValueToText (xlsx raw:false parity)', () => {
	it('flattens exceljs object values to display text', () => {
		expect(cellValueToText(null)).toBeNull();
		expect(cellValueToText(undefined)).toBeNull();
		expect(cellValueToText('x')).toBe('x');
		expect(cellValueToText(42)).toBe('42');
		expect(cellValueToText(1.5)).toBe('1.5');
		expect(cellValueToText(false)).toBe('FALSE');
		expect(cellValueToText(new Date(Date.UTC(2021, 10, 9)))).toBe('11/9/21');
		expect(cellValueToText({ richText: [{ text: 'a' }, { text: 'b' }] })).toBe('ab');
		expect(cellValueToText({ text: 'link', hyperlink: 'https://x.test' })).toBe('link');
		expect(cellValueToText({ formula: '1+1', result: 2 } as ExcelJS.CellValue)).toBe('2');
		expect(cellValueToText({ formula: 'X()' } as ExcelJS.CellValue)).toBeNull();
		expect(cellValueToText({ error: '#N/A' } as ExcelJS.CellValue)).toBe('#N/A');
	});
});

describe('Library sheet → source rows → import rows', () => {
	it('reads the Library sheet like xlsx sheet_to_json(header:1, raw:false, defval:null)', async () => {
		const aoa = await readSheetTextRows(await makeWorkbookBuffer(), 'Library');
		expect(aoa).toHaveLength(6);
		expect(aoa[0]).toEqual(HEADER);
		expect(aoa[1]).toEqual([
			'  Zyxwv, Quentin  ',
			'ZZS',
			'CMT',
			' Testbook of Nowhere ',
			'3',
			null,
			null,
			'Read',
			null,
			'Note A'
		]);
		expect(aoa[3]).toEqual(Array(10).fill(null));
		expect(aoa[4][9]).toBe('1/2/20');
	});

	it('maps rows with trimming, blank-row skipping and Excel row numbers', async () => {
		const sources = sourceRowsFromTextRows(
			await readSheetTextRows(await makeWorkbookBuffer(), 'Library')
		);
		expect(sources).toEqual([
			{
				src_row: 2,
				author: 'Zyxwv, Quentin',
				series: 'ZZS',
				subject: 'CMT',
				title: 'Testbook of Nowhere',
				status: 'Read',
				borrowed: null,
				notes: 'Note A'
			},
			{
				src_row: 3,
				author: 'Qwerty, Alma',
				series: null,
				subject: 'CMT',
				title: 'Rich Title Volume',
				status: 'unread',
				borrowed: 'TRUE',
				notes: 'ab'
			},
			{
				src_row: 5,
				author: null,
				series: null,
				subject: null,
				title: 'Lonely Title Zzq',
				status: null,
				borrowed: null,
				notes: '1/2/20'
			}
		]);
	});

	it('feeds build() to produce import rows', async () => {
		const sources = sourceRowsFromTextRows(
			await readSheetTextRows(await makeWorkbookBuffer(), 'Library')
		);
		const { rows } = build(sources, new Map());
		const first = rows.find((r) => r.src_row === 2);
		expect(first).toMatchObject({
			title: 'Testbook of Nowhere',
			genre: 'Commentary',
			source_subject: 'CMT',
			source_status: 'Read'
		});
		expect(first?.authors[0]).toMatchObject({ last_name: 'Zyxwv', first_name: 'Quentin' });
		const second = rows.find((r) => r.src_row === 3);
		expect(second?.title).toBe('Rich Title Volume');
		expect(second?.authors[0]).toMatchObject({ last_name: 'Qwerty', first_name: 'Alma' });
	});

	it('throws when the Library sheet is missing', async () => {
		const wb = new ExcelJS.Workbook();
		wb.addWorksheet('Nope');
		const buf = Buffer.from(await wb.xlsx.writeBuffer());
		await expect(readSheetTextRows(buf, 'Library')).rejects.toThrow(/Library sheet not found/);
	});
});
