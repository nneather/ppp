/**
 * Spreadsheet reading for buildImportRows (exceljs; replaced `xlsx`, which has
 * unfixed advisories).
 *
 * `worksheetToTextRows` mirrors what xlsx's
 * `sheet_to_json(ws, { header: 1, raw: false, defval: null })` produced:
 *   - one array per sheet row starting at row 1 (blank rows kept, so array
 *     index + 1 === Excel row number);
 *   - one entry per column A..last used column; missing cells → null;
 *   - every present cell → display text (rich text flattened, hyperlinks → their
 *     text, formulas → cached result, booleans → TRUE/FALSE, errors → "#N/A"…,
 *     dates → m/d/yy like xlsx's default date format, numbers → plain String()).
 */
import ExcelJS from 'exceljs';

export type TextRow = (string | null)[];

type RichTextRun = { text: string };

function formatDate(d: Date): string {
	// exceljs returns date cells as UTC Dates; xlsx's default date format is m/d/yy.
	const yy = String(d.getUTCFullYear() % 100).padStart(2, '0');
	return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${yy}`;
}

/** Convert an exceljs cell value to the display string xlsx (raw: false) gave. */
export function cellValueToText(value: ExcelJS.CellValue | undefined): string | null {
	if (value === null || value === undefined) return null;
	if (typeof value === 'string') return value;
	if (typeof value === 'number') return String(value);
	if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
	if (value instanceof Date) return formatDate(value);
	if (typeof value === 'object') {
		if ('richText' in value && Array.isArray(value.richText)) {
			return (value.richText as RichTextRun[]).map((r) => r.text ?? '').join('');
		}
		if ('hyperlink' in value) {
			const text = (value as { text?: unknown }).text;
			if (text === undefined || text === null) return String(value.hyperlink ?? '');
			return cellValueToText(text as ExcelJS.CellValue);
		}
		if ('formula' in value || 'sharedFormula' in value) {
			return cellValueToText((value as { result?: ExcelJS.CellValue }).result);
		}
		if ('error' in value) return String((value as { error: unknown }).error);
	}
	return String(value);
}

export function worksheetToTextRows(ws: ExcelJS.Worksheet): TextRow[] {
	const lastRow = ws.rowCount;
	const lastCol = ws.columnCount;
	const out: TextRow[] = [];
	for (let r = 1; r <= lastRow; r++) {
		const row = ws.getRow(r);
		const arr: TextRow = [];
		for (let c = 1; c <= lastCol; c++) {
			const cell = row.getCell(c);
			// Merged non-master cells have no own value in xlsx output.
			if (cell.isMerged && cell.master !== cell) {
				arr.push(null);
				continue;
			}
			arr.push(cellValueToText(cell.value));
		}
		out.push(arr);
	}
	return out;
}

/** Load an .xlsx buffer and return the named sheet as text rows. */
export async function readSheetTextRows(
	buf: Buffer | ArrayBuffer,
	sheetName: string
): Promise<TextRow[]> {
	const wb = new ExcelJS.Workbook();
	await wb.xlsx.load(buf as Parameters<typeof wb.xlsx.load>[0]);
	const ws = wb.getWorksheet(sheetName);
	if (!ws) throw new Error(`${sheetName} sheet not found in xlsx`);
	return worksheetToTextRows(ws);
}
