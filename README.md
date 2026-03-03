<![CDATA[# 🏥 NHCX Legacy Data → FHIR R4 Converter

> **Open-source microservice** that converts legacy healthcare data (Excel, JSON, SQL dumps, HL7 v2) into **NHCX-compliant FHIR R4 bundles** for seamless integration with India's National Health Claims Exchange.

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-View_Project-6366f1?style=for-the-badge)](https://keerthan614.github.io/nhcx-legacy-to-fhir)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![FHIR R4](https://img.shields.io/badge/FHIR-R4-ef4444?style=flat-square)](https://hl7.org/fhir/R4/)
[![NHCX](https://img.shields.io/badge/NHCX-Compliant-06b6d4?style=flat-square)](https://nhcx.abdm.gov.in)
[![NHA Hackathon](https://img.shields.io/badge/NHA_Hackathon-PS--01-10b981?style=flat-square)](https://nha.gov.in)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](LICENSE)

---

## ✨ Features

- 🔄 **Multi-Format Ingestion** — Excel (.xlsx), JSON, SQL dumps, HL7 v2.x
- 🧠 **Auto-Detection** — Automatically identifies input format
- 🗺️ **SNOMED CT / ICD-10 Mapping** — Configuration-driven code mapping
- 📦 **FHIR R4 Bundle Generation** — Patient, Practitioner, Organization, Encounter, Condition, Procedure, Observation, Claim
- ✅ **NRCeS Profile Validation** — Built-in validation with error reporting
- 🖥️ **Web Dashboard** — Drag-and-drop conversion with live FHIR preview
- 📊 **Bulk Processing** — Batch conversion for large datasets

## 📈 Results

| Metric | Value |
|--------|-------|
| Legacy Records Processed | **96** |
| FHIR Bundles Generated | **96** |
| Validation Score | **100%** |
| Supported Formats | **4** (Excel, JSON, SQL, HL7 v2) |
| FHIR Resource Types | **8** |

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/keerthan614/nhcx-legacy-to-fhir.git
cd nhcx-legacy-to-fhir

# Install dependencies
npm install

# Start the server
npm start

# Open in browser
open http://localhost:3000
```

### Bulk Output Generation
```bash
npm run generate
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/convert` | Upload legacy files → returns FHIR bundles |
| `GET` | `/api/health` | Health check |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Web Dashboard                      │
│              (Drag & Drop Interface)                 │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│               Format Auto-Detector                   │
│         Excel │ JSON │ SQL │ HL7 v2                  │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│              Parser Layer                            │
│  excelParser │ jsonParser │ sqlParser │ hl7Parser    │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│           SNOMED CT / ICD-10 Mapper                  │
│        (Config-driven code mapping)                  │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│          FHIR R4 Resource Builders                   │
│  Patient │ Practitioner │ Organization │ Encounter   │
│  Condition │ Procedure │ Claim │ Coverage            │
└──────────────────────┬──────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────┐
│         NRCeS Profile Validator                      │
│        (Validation + Error Reporting)                │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
              NHCX FHIR R4 Bundle
```

## 📁 Project Structure

```
nhcx-legacy-to-fhir/
├── config/
│   ├── mappings.yaml              # Field mapping configuration
│   ├── snomed_diagnosis.yaml      # SNOMED CT diagnosis codes
│   └── snomed_procedures.yaml     # SNOMED CT procedure codes
├── public/
│   ├── index.html                 # Web dashboard
│   ├── style.css                  # Dashboard styles
│   └── app.js                     # Frontend logic
├── src/
│   ├── server.js                  # Express API server
│   ├── parsers/                   # Format-specific parsers
│   ├── mappings/                  # SNOMED/ICD-10 mapper
│   ├── fhir/                      # FHIR resource builders
│   ├── bundles/                   # Bundle generators
│   ├── validator/                 # NRCeS validation
│   └── output/                    # Bulk output generator
├── sample-output/                 # Sample FHIR R4 bundles
└── package.json
```

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 18+ |
| Framework | Express.js |
| Excel Parsing | xlsx |
| Config | js-yaml |
| ID Generation | uuid |
| Code Mapping | SNOMED CT, ICD-10 |

## 📄 License

MIT License — Built for the NHA NHCX Hackathon (PS-01)

---

**Author:** Keerthan Reddy | **Participant ID:** NHA_304460
]]>
