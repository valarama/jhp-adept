// ============================================================================
// AZURE BLOB STORAGE CONFIGURATION FOR JHP SAMPLES
// ============================================================================
// 
// This file configures Azure Blob Storage to store the 75 sample files
// organized in 9 folders (3 workstreams x 3 complexity levels)
//
// BLOB CONTAINER STRUCTURE:
// jhp-samples/
// ├── sas/
// │   ├── simple/      (25 samples: SAS_S_001 to SAS_S_025)
// │   ├── medium/      (25 samples: SAS_M_001 to SAS_M_025)
// │   └── complex/     (25 samples: SAS_C_001 to SAS_C_025)
// ├── informatica/
// │   ├── simple/      (25 samples)
// │   ├── medium/      (25 samples)
// │   └── complex/     (25 samples)
// └── ssis/
//     ├── simple/      (25 samples)
//     ├── medium/      (25 samples)
//     └── complex/     (25 samples)
//
// ============================================================================

export const AZURE_BLOB_CONFIG = {
  // Connection string from Azure Portal > Storage Account > Access Keys
  connectionString: process.env.AZURE_BLOB_CONNECTION_STRING || '',
  
  // Container name for samples
  containerName: 'jhp-samples',
  
  // Folder structure
  folders: {
    sas: {
      simple: 'sas/simple/',
      medium: 'sas/medium/',
      complex: 'sas/complex/'
    },
    informatica: {
      simple: 'informatica/simple/',
      medium: 'informatica/medium/',
      complex: 'informatica/complex/'
    },
    ssis: {
      simple: 'ssis/simple/',
      medium: 'ssis/medium/',
      complex: 'ssis/complex/'
    }
  }
};

// ============================================================================
// SAMPLE FILE NAMING CONVENTION
// ============================================================================
//
// SAS:         SAS_S_001.sas, SAS_M_001.sas, SAS_C_001.sas
// Informatica: INFA_S_001.xml, INFA_M_001.xml, INFA_C_001.xml  
// SSIS:        SSIS_S_001.dtsx, SSIS_M_001.dtsx, SSIS_C_001.dtsx
//
// ============================================================================

export const SAMPLE_PATTERNS = {
  sas: {
    prefix: 'SAS',
    extension: '.sas',
    simple: 'S',
    medium: 'M', 
    complex: 'C'
  },
  informatica: {
    prefix: 'INFA',
    extension: '.xml',
    simple: 'S',
    medium: 'M',
    complex: 'C'
  },
  ssis: {
    prefix: 'SSIS',
    extension: '.dtsx',
    simple: 'S',
    medium: 'M',
    complex: 'C'
  }
};

// ============================================================================
// AZURE CLI COMMANDS TO CREATE BLOB STRUCTURE
// ============================================================================
//
// Run these commands to set up Azure Blob Storage:
//
// # 1. Create Storage Account (if not exists)
// az storage account create \
//     --name jhpdemostorage \
//     --resource-group fabrics \
//     --location eastus2 \
//     --sku Standard_LRS
//
// # 2. Get Connection String
// az storage account show-connection-string \
//     --name jhpdemostorage \
//     --resource-group fabrics
//
// # 3. Create Container
// az storage container create \
//     --name jhp-samples \
//     --connection-string "<your-connection-string>"
//
// # 4. Create Folder Structure (upload placeholder files)
// az storage blob upload-batch \
//     --destination jhp-samples \
//     --source ./public/samples \
//     --connection-string "<your-connection-string>"
//
// ============================================================================

export default AZURE_BLOB_CONFIG;
