/**
 * Parser Index - Auto-detects file type and routes to correct parser
 */
const path = require('path');
const fs = require('fs');
const { parseExcel, parseCSV } = require('./excelParser');
const { parseSQLDump } = require('./sqlParser');
const { parseHL7 } = require('./hl7Parser');
const { parseJSON } = require('./jsonParser');

/**
 * Parse a file based on its extension
 * @param {string} filePath - Path to the file
 * @returns {{ format: string, records: Object[] }}
 */
function parseFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);

    switch (ext) {
        case '.xlsx':
        case '.xls': {
            const result = parseExcel(filePath);
            return { format: result.format, records: result.allRecords };
        }

        case '.csv': {
            const result = parseCSV(content);
            return { format: 'csv', records: result.allRecords };
        }

        case '.sql': {
            const textContent = content.toString('utf-8');
            const records = parseSQLDump(textContent);
            return { format: 'sql_dump', records };
        }

        case '.hl7':
        case '.txt': {
            const textContent = content.toString('utf-8');
            // Check if it looks like HL7
            if (textContent.includes('MSH|')) {
                const records = parseHL7(textContent);
                return { format: 'hl7_v2', records };
            }
            // Might be a flat file
            return { format: 'text', records: [{ type: 'generic', content: textContent }] };
        }

        case '.json': {
            const textContent = content.toString('utf-8');
            const records = parseJSON(textContent);
            return { format: 'json', records };
        }

        case '.xml': {
            // Basic XML support
            const textContent = content.toString('utf-8');
            return { format: 'xml', records: [{ type: 'generic', content: textContent }] };
        }

        default:
            throw new Error(`Unsupported file format: ${ext}`);
    }
}

/**
 * Parse buffer content with known type
 */
function parseBuffer(buffer, filename) {
    const ext = path.extname(filename).toLowerCase();

    if (ext === '.xlsx' || ext === '.xls') {
        // Write to temp and parse
        const tmpPath = path.join('/tmp', `nhcx_${Date.now()}_${filename}`);
        fs.writeFileSync(tmpPath, buffer);
        const result = parseExcel(tmpPath);
        fs.unlinkSync(tmpPath);
        return { format: result.format, records: result.allRecords };
    }

    const textContent = buffer.toString('utf-8');

    if (ext === '.sql') {
        return { format: 'sql_dump', records: parseSQLDump(textContent) };
    }

    if (ext === '.json') {
        return { format: 'json', records: parseJSON(textContent) };
    }

    if (ext === '.hl7' || textContent.includes('MSH|')) {
        return { format: 'hl7_v2', records: parseHL7(textContent) };
    }

    if (ext === '.csv') {
        const result = parseCSV(buffer);
        return { format: 'csv', records: result.allRecords };
    }

    return { format: 'unknown', records: [] };
}

module.exports = { parseFile, parseBuffer };
