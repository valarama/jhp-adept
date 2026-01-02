# JHP Code Conversion ADEPT

**AI-Driven Enterprise Processing Tool for Legacy Code Migration**

[![Azure](https://img.shields.io/badge/Azure-Deployed-blue)](https://jhp-conversion-demo.azurewebsites.net)
[![Next.js](https://img.shields.io/badge/Next.js-14.0.4-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)

A sophisticated web application that accelerates legacy code migration for healthcare data warehouse modernization. Leverages AI to convert SAS, Informatica, SSIS, and SQL Server code to PySpark for Microsoft Fabric deployment.

## 🚀 Live Demo

**Application URL:** https://jhp-conversion-demo.azurewebsites.net

## ✨ Features

- **4-Stage Agent Pipeline**
  - Stage 1: Assessment & Analysis
  - Stage 2: Code Conversion to PySpark
  - Stage 3: Testing & Validation
  - Stage 4: Fabric Deployment Artifacts

- **Multi-Platform Support**
  - SAS Programs (.sas)
  - Informatica PowerCenter (.xml)
  - SSIS Packages (.dtsx)
  - SQL Server (.sql)

- **AI-Powered Conversion**
  - Google Gemini 2.5 API integration
  - Context-enhanced prompts with YAML files
  - Healthcare-specific terminology (HEDIS, Member, Claim, Provider)

- **Intelligent Confidence Scoring**
  - Platform-specific pattern recognition
  - Complexity penalties and bonuses
  - Deployment readiness recommendations

- **Microsoft Fabric Integration**
  - One-click notebook deployment
  - Direct workspace integration
  - Copy-ready PySpark code

## 📁 Project Structure

```
jhp-code-conversion-adept/
├── app/
│   ├── api/
│   │   ├── blob/route.ts      # Azure Blob Storage API
│   │   ├── fabric/route.ts    # Microsoft Fabric API
│   │   └── gemini/route.ts    # AI Processing API
│   ├── layout.tsx             # App layout
│   └── page.tsx               # Main UI component
├── lib/
│   └── utils.ts               # Utility functions
├── .env.local                 # Environment variables (template)
├── .deployment                # Azure deployment config
├── next.config.js             # Next.js configuration
├── package.json               # Dependencies
├── startup.sh                 # Azure startup script
└── tsconfig.json              # TypeScript config
```

## 🛠️ Technology Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 14.0.4 |
| Language | TypeScript 5.x |
| AI Provider | Google Gemini 2.5 Flash |
| Cloud Platform | Microsoft Azure App Service |
| Storage | Azure Blob Storage |
| Target Platform | Microsoft Fabric (Lakehouse, Delta Lake) |
| Runtime | Node.js 20 LTS |

## ⚙️ Configuration

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# Google Gemini API
GEMINI_API_KEY=your-gemini-api-key

# Azure Blob Storage
AZURE_STORAGE_ACCOUNT_NAME=jhpdemostorage
AZURE_STORAGE_CONTAINER_NAME=jhp-samples
AZURE_STORAGE_ACCOUNT_KEY=your-storage-key

# Microsoft Fabric
FABRIC_WORKSPACE_ID=your-workspace-guid
FABRIC_USER_TOKEN=your-bearer-token
```

### Azure Blob Storage Structure

```
jhp-samples/
├── samples/
│   ├── sas/
│   │   ├── simple/
│   │   ├── medium/
│   │   └── complex/
│   ├── informatica/
│   ├── ssis/
│   └── sql/
└── context/
    ├── sas-examples.yaml
    ├── sas-dictionary.yaml
    ├── sas-gotchas.yaml
    └── ...
```

## 🚀 Deployment

### Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

### Azure App Service Deployment

```bash
# Build the application
npm run build

# Create deployment package
zip -r jhp-deploy.zip .next node_modules package.json server.js startup.sh .deployment

# Deploy to Azure
az webapp deploy \
  --resource-group jhp-conversion-demo_group \
  --name jhp-conversion-demo \
  --src-path jhp-deploy.zip \
  --type zip

# Set environment variables
az webapp config appsettings set \
  --name jhp-conversion-demo \
  --resource-group jhp-conversion-demo_group \
  --settings \
    GEMINI_API_KEY="your-key" \
    AZURE_STORAGE_ACCOUNT_NAME="jhpdemostorage" \
    AZURE_STORAGE_CONTAINER_NAME="jhp-samples" \
    AZURE_STORAGE_ACCOUNT_KEY="your-key" \
    FABRIC_WORKSPACE_ID="your-workspace-id" \
    FABRIC_USER_TOKEN="your-token"

# Restart application
az webapp restart \
  --name jhp-conversion-demo \
  --resource-group jhp-conversion-demo_group
```

## 📊 Confidence Scoring

The application uses an intelligent confidence scoring algorithm:

### Base Scores by Stage
- Stage 1: 45% (Initial analysis)
- Stage 2: 55% (Code conversion)
- Stage 3: 65% (Testing)
- Stage 4: 70% (Deployment)

### Platform-Specific Adjustments

**SAS:**
- +10% for DATA/PROC patterns
- +8% for healthcare context
- -5% for macros
- -3% for PROC SQL

**Informatica:**
- +8% for examples context
- +6% for dictionary mappings
- -5% for SCD processing

**SSIS:**
- +10% for DataFlow patterns
- -8% for Script components

### Confidence Levels
| Score | Level | Recommendation |
|-------|-------|----------------|
| 80%+ | High | ✅ Safe for automated deployment |
| 65-79% | Good | 🟢 Light review recommended |
| 50-64% | Medium | ⚠️ Detailed review required |
| <50% | Low | ❌ Manual conversion recommended |

## 🔑 API Endpoints

### POST /api/gemini
Process code through AI pipeline.

```json
{
  "code": "string",
  "platform": "sas|informatica|ssis|sql",
  "stage": 1|2|3|4,
  "prompt": "string (optional)",
  "previousOutput": "string"
}
```

### GET /api/blob
List sample files from Azure Blob Storage.

### POST /api/fabric
Deploy notebooks to Microsoft Fabric.

```json
{
  "action": "deploy|run|status|list",
  "notebookName": "string",
  "pysparkCode": "string"
}
```

## 🔄 Fabric Token Refresh

The Fabric token expires approximately every hour. To refresh:

1. Go to https://app.fabric.microsoft.com
2. Press F12 → Network tab → Refresh
3. Click any `api.fabric.microsoft.com` request
4. Copy the `Authorization: Bearer eyJ0...` token
5. Update `FABRIC_USER_TOKEN` in Azure App Service

## 📝 Usage

1. **Open the application** at https://jhp-conversion-demo.azurewebsites.net
2. **Select a sample file** or upload your own code
3. **Run Stage 1** to analyze the code
4. **Run Stage 2** to convert to PySpark
5. **Review confidence score** and recommendations
6. **Deploy to Fabric** or copy the converted code

## 🏥 Healthcare Context

The application is optimized for healthcare data warehouse migration:
- Member demographics and eligibility
- Provider attribution and roster
- Claims processing
- HEDIS quality measures
- PHI/PII handling patterns

## 📄 License

Proprietary - Mastech Digital © 2026

## 🤝 Contributing

For internal use only. Contact the development team for contributions.

## 📞 Support

- **Application Issues:** Check Azure App Service logs
- **Fabric Deployment:** Verify token is current
- **AI Responses:** Review prompt customization

---

**Built with ❤️ by Mastech Digital for Jefferson Health Plans**
