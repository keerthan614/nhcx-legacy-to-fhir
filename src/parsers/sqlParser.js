/**
 * SQL Dump Parser
 * Parses MySQL .sql dump files (like hmis_db.sql) into structured records
 * Extracts INSERT statements and maps to intermediate schema
 */

function parseSQLDump(content) {
    const tables = {};
    const lines = content.split('\n');

    let currentInsert = '';
    let currentTable = '';
    let currentColumns = [];

    for (const line of lines) {
        const trimmed = line.trim();

        // Detect INSERT INTO statements
        const insertMatch = trimmed.match(/^INSERT INTO `(\w+)`\s*\(([^)]+)\)\s*VALUES\s*/i);
        if (insertMatch) {
            currentTable = insertMatch[1];
            currentColumns = insertMatch[2].split(',').map(c => c.trim().replace(/`/g, ''));
            if (!tables[currentTable]) tables[currentTable] = [];

            // Parse values from the same line
            const valuesStr = trimmed.substring(trimmed.indexOf('VALUES') + 6).trim();
            parseValues(valuesStr, currentColumns, tables[currentTable]);
            continue;
        }

        // Continuation of VALUES on next lines
        if (currentTable && (trimmed.startsWith('(') || trimmed.startsWith(','))) {
            parseValues(trimmed, currentColumns, tables[currentTable]);
            if (trimmed.endsWith(';')) {
                currentTable = '';
                currentColumns = [];
            }
        }

        // End of INSERT
        if (trimmed.endsWith(';') && currentTable) {
            currentTable = '';
            currentColumns = [];
        }
    }

    // Convert parsed tables to intermediate records
    return normalizeSQL(tables);
}

/**
 * Parse SQL VALUES clause into row objects
 */
function parseValues(valuesStr, columns, targetArray) {
    // Remove trailing semicolon and comma
    let str = valuesStr.replace(/;$/, '').trim();

    // Find each (value1, value2, ...) tuple
    const tupleRegex = /\(([^)]*(?:'[^']*'[^)]*)*)\)/g;
    let match;

    while ((match = tupleRegex.exec(str)) !== null) {
        const values = parseCSVValues(match[1]);
        const row = {};

        for (let i = 0; i < columns.length && i < values.length; i++) {
            row[columns[i]] = cleanValue(values[i]);
        }

        targetArray.push(row);
    }
}

/**
 * Parse comma-separated values respecting quoted strings
 */
function parseCSVValues(str) {
    const values = [];
    let current = '';
    let inQuote = false;
    let quoteChar = '';

    for (let i = 0; i < str.length; i++) {
        const ch = str[i];

        if (inQuote) {
            if (ch === quoteChar && str[i + 1] !== quoteChar) {
                inQuote = false;
            } else if (ch === quoteChar && str[i + 1] === quoteChar) {
                current += ch;
                i++; // skip escaped quote
            } else {
                current += ch;
            }
        } else {
            if (ch === "'" || ch === '"') {
                inQuote = true;
                quoteChar = ch;
            } else if (ch === ',') {
                values.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
    }
    values.push(current.trim());
    return values;
}

/**
 * Clean a SQL value
 */
function cleanValue(val) {
    if (val === 'NULL' || val === 'null') return null;
    // Remove surrounding quotes
    if ((val.startsWith("'") && val.endsWith("'")) || (val.startsWith('"') && val.endsWith('"'))) {
        return val.slice(1, -1).replace(/''/g, "'");
    }
    // Try number
    const num = Number(val);
    if (!isNaN(num) && val.length > 0) return num;
    return val;
}

/**
 * Convert SQL tables to intermediate records
 */
function normalizeSQL(tables) {
    const records = [];

    // Build lookup maps
    const patients = {};
    (tables.patient_master || []).forEach(p => { patients[p.patient_id] = p; });

    const encounters = {};
    (tables.encounter_master || []).forEach(e => { encounters[e.encounter_id] = e; });

    const policies = {};
    (tables.policies || []).forEach(p => {
        if (!policies[p.abhanumber]) policies[p.abhanumber] = [];
        policies[p.abhanumber].push(p);
    });

    // Generate Coverage Eligibility records from patients + policies
    for (const [patId, patient] of Object.entries(patients)) {
        const patPolicies = policies[patient.abha_number] || [];
        for (const policy of patPolicies) {
            if (policy.status === 'deleted') continue;
            records.push({
                type: 'coverage_eligibility',
                patientId: patId,
                fullName: patient.full_name,
                gender: patient.gender,
                dob: patient.dob,
                phone: patient.phone,
                email: patient.email,
                address: patient.address,
                abhaNumber: patient.abha_number,
                abhaAddress: patient.abha_address,
                memberId: policy.memberid,
                productId: policy.productid,
                productName: policy.productname,
                payerId: policy.payerid,
                policyNo: policy.productid,
                insuranceCompany: policy.productname
            });
        }
    }

    // Generate Claim records from billing + encounters
    for (const bill of (tables.billing || [])) {
        const encounter = encounters[bill.encounter_id] || {};
        const patient = patients[bill.patient_id] || {};

        records.push({
            type: 'claim',
            claimId: bill.bill_id,
            patientId: bill.patient_id,
            fullName: patient.full_name,
            gender: patient.gender,
            dob: patient.dob,
            phone: patient.phone,
            abhaNumber: patient.abha_number,
            address: patient.address,
            encounterId: bill.encounter_id,
            encounterType: encounter.encounter_type || 'OPD',
            admissionDate: encounter.admission_date,
            dischargeDate: encounter.discharge_date,
            department: encounter.department,
            doctorName: encounter.doctor_name,
            chiefComplaint: encounter.chief_complaint,
            diagnosis: encounter.diagnosis,
            billAmount: bill.total_amount,
            insuranceAmount: bill.insurance_amount,
            paidAmount: bill.paid_amount,
            billDate: bill.bill_date,
            paymentMode: bill.payment_mode,
            breakdown: bill.breakdown
        });
    }

    // Add patient records
    for (const patient of (tables.patient_master || [])) {
        records.push({
            type: 'patient',
            patientId: patient.patient_id,
            fullName: patient.full_name,
            gender: patient.gender,
            dob: patient.dob,
            phone: patient.phone,
            email: patient.email,
            address: patient.address,
            abhaNumber: patient.abha_number,
            bloodGroup: patient.blood_group
        });
    }

    return records;
}

module.exports = { parseSQLDump };
