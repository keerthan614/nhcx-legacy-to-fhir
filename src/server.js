/**
 * NHCX FHIR Converter - Express Server
 * REST API + Web UI for converting legacy healthcare data to NHCX-aligned FHIR bundles
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parseFile, parseBuffer } = require('./parsers');
const { generateCoverageEligibilityBundle } = require('./bundles/coverageEligibilityBundle');
const { generateClaimBundle } = require('./bundles/claimBundle');
const { generateCommunicationBundle } = require('./bundles/communicationBundle');
const { validateBundle } = require('./validator/validator');

const app = express();
const PORT = process.env.PORT || 3000;

// Multer storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'nhcx-fhir-converter', version: '1.0.0' });
});

/**
 * POST /api/convert
 * Upload a legacy file and convert to NHCX-aligned FHIR bundles
 */
app.post('/api/convert', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const filename = req.file.originalname;
        const bundleType = req.body.bundleType || 'auto';
        const useType = req.body.useType || 'claim';

        console.log(`[CONVERT] Processing file: ${filename} (${req.file.size} bytes)`);

        // Parse the file
        let parsed;
        const ext = path.extname(filename).toLowerCase();

        if (ext === '.xlsx' || ext === '.xls') {
            // Write to temp for xlsx parsing
            const tmpPath = path.join('/tmp', `nhcx_${Date.now()}_${filename}`);
            fs.writeFileSync(tmpPath, req.file.buffer);
            parsed = parseFile(tmpPath);
            fs.unlinkSync(tmpPath);
        } else {
            parsed = parseBuffer(req.file.buffer, filename);
        }

        console.log(`[CONVERT] Parsed ${parsed.records.length} records (format: ${parsed.format})`);

        // Generate FHIR bundles based on record types
        const bundles = [];
        const validationResults = [];
        let coverageCount = 0, claimCount = 0, communicationCount = 0;

        // Limit processing for large files (e.g., Sample 1 has 1000 rows)
        const maxRecords = parseInt(req.body.maxRecords) || 20;
        const recordsToProcess = parsed.records.slice(0, maxRecords);

        for (const record of recordsToProcess) {
            // Determine bundle type
            let effectiveBundleType = bundleType;
            if (bundleType === 'auto') {
                effectiveBundleType = determineBundleType(record);
            }

            let bundle;
            switch (effectiveBundleType) {
                case 'coverage_eligibility':
                    bundle = generateCoverageEligibilityBundle(record);
                    coverageCount++;
                    break;
                case 'claim':
                case 'preauth':
                    bundle = generateClaimBundle(record, effectiveBundleType === 'preauth' ? 'preauthorization' : 'claim');
                    claimCount++;
                    break;
                case 'communication':
                    bundle = generateCommunicationBundle(record);
                    communicationCount++;
                    break;
                default:
                    // Try to generate a claim bundle as default
                    bundle = generateClaimBundle(record, 'claim');
                    claimCount++;
            }

            // Validate the bundle
            const validation = validateBundle(bundle);
            validationResults.push(validation);
            bundles.push({ bundle, validation, sourceRecord: record });
        }

        const totalValid = validationResults.filter(v => v.valid).length;
        const totalErrors = validationResults.reduce((sum, v) => sum + v.errors.length, 0);
        const totalWarnings = validationResults.reduce((sum, v) => sum + v.warnings.length, 0);

        console.log(`[CONVERT] Generated ${bundles.length} bundles (${totalValid} valid, ${totalErrors} errors, ${totalWarnings} warnings)`);

        res.json({
            success: true,
            sourceFile: filename,
            sourceFormat: parsed.format,
            totalSourceRecords: parsed.records.length,
            processedRecords: recordsToProcess.length,
            summary: {
                coverageEligibilityBundles: coverageCount,
                claimBundles: claimCount,
                communicationBundles: communicationCount,
                totalBundles: bundles.length,
                validBundles: totalValid,
                totalErrors,
                totalWarnings
            },
            bundles: bundles.map(b => ({
                bundleId: b.bundle.id,
                bundleType: b.validation.summary.bundleType,
                entryCount: b.bundle.entry.length,
                valid: b.validation.valid,
                errors: b.validation.errors,
                warnings: b.validation.warnings,
                fhirBundle: b.bundle
            }))
        });

    } catch (error) {
        console.error('[CONVERT] Error:', error);
        res.status(500).json({ error: error.message, stack: error.stack });
    }
});

/**
 * POST /api/convert-text
 * Convert pasted HL7 v2.x text or JSON content
 */
app.post('/api/convert-text', (req, res) => {
    try {
        const { content, format, bundleType } = req.body;
        if (!content) {
            return res.status(400).json({ error: 'No content provided' });
        }

        let records = [];
        if (format === 'hl7' || content.includes('MSH|')) {
            const { parseHL7 } = require('./parsers/hl7Parser');
            records = parseHL7(content);
        } else if (format === 'json' || content.trim().startsWith('{') || content.trim().startsWith('[')) {
            const { parseJSON } = require('./parsers/jsonParser');
            records = parseJSON(content);
        } else {
            const { parseSQLDump } = require('./parsers/sqlParser');
            records = parseSQLDump(content);
        }

        const bundles = [];
        for (const record of records.slice(0, 20)) {
            const effectiveBundleType = bundleType || determineBundleType(record);
            let bundle;

            switch (effectiveBundleType) {
                case 'coverage_eligibility':
                    bundle = generateCoverageEligibilityBundle(record);
                    break;
                case 'communication':
                    bundle = generateCommunicationBundle(record);
                    break;
                default:
                    bundle = generateClaimBundle(record, 'claim');
            }

            const validation = validateBundle(bundle);
            bundles.push({
                bundleId: bundle.id,
                bundleType: validation.summary.bundleType,
                entryCount: bundle.entry.length,
                valid: validation.valid,
                errors: validation.errors,
                warnings: validation.warnings,
                fhirBundle: bundle
            });
        }

        res.json({ success: true, totalRecords: records.length, bundles });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/sample-hl7
 * Get a sample HL7 v2.x message for demo
 */
app.get('/api/sample-hl7', (req, res) => {
    const { generateSampleHL7 } = require('./parsers/hl7Parser');
    res.json({ content: generateSampleHL7() });
});

/**
 * Determine the best bundle type for a record
 */
function determineBundleType(record) {
    if (record.type === 'coverage_eligibility') return 'coverage_eligibility';
    if (record.type === 'claim') return 'claim';
    if (record.type === 'communication') return 'communication';

    // Heuristic: if record has insurance fields but no billing, it's eligibility
    if ((record.policyNo || record.insuranceId || record.memberId) &&
        !(record.billAmount || record.totalAmount || record.claimAmount)) {
        return 'coverage_eligibility';
    }

    // If record has billing/claim fields, it's a claim
    if (record.billAmount || record.totalAmount || record.claimId || record.claimNo || record.claimAmount) {
        return 'claim';
    }

    return 'claim'; // default
}

// Start server
app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════╗
║  NHCX FHIR Converter Microservice v1.0.0            ║
║  Legacy Systems → NHCX-aligned FHIR Bundles         ║
║                                                      ║
║  Web UI: http://localhost:${PORT}                      ║
║  API:    http://localhost:${PORT}/api/convert           ║
║                                                      ║
║  Supports: Excel/CSV, SQL Dump, HL7 v2.x, JSON      ║
║  Output:  CoverageEligibility, Claim, Communication  ║
╚══════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
