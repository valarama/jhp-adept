'use client';

import { useState, useEffect, useCallback } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface SampleFile {
  name: string;
  path: string;
  workstream: string;
  complexity: string;
  fullPath: string;
  id?: string;
}

interface StageOutput {
  text: string;
  timestamp: string;
  tokens?: { prompt: number; output: number };
  confidence?: {
    score: number;
    percentage: string;
    factors: Record<string, number>;
    recommendations: string[];
  };
  contextUsed?: {
    examples: boolean;
    dictionary: boolean;
    gotchas: boolean;
  };
}

interface AgentJob {
  id: string;
  name: string;
  platform: 'sas' | 'informatica' | 'ssis' | 'sql';
  sourceCode: string;
  fileName: string;
  createdAt: string;
  currentStage: number;
  stages: {
    [key: number]: {
      prompt: string;
      output: StageOutput | null;
      status: 'pending' | 'running' | 'completed' | 'error';
      error?: string;
    };
  };
}

// ============================================================================
// PLATFORM-SPECIFIC PROMPTS (Editable by User)
// ============================================================================

const DEFAULT_PROMPTS: Record<string, Record<number, string>> = {
  sas: {
    1: `You are a SAS code analysis expert for healthcare data warehouse migration to Microsoft Fabric.

ANALYZE the following SAS code and provide:

1. **CODE STRUCTURE**
   - Identify all DATA steps, PROC steps, and macro definitions
   - List all input/output datasets
   - Map library references (WORK, permanent libraries)

2. **TRANSFORMATION PATTERNS**
   - DATA step operations (SET, MERGE, BY, IF-THEN-ELSE)
   - PROC SQL queries (joins, subqueries, case statements)
   - Macro variables and macro calls
   - Array processing and DO loops

3. **HEALTHCARE CONTEXT**
   - Identify healthcare-specific logic (Member, Provider, Claim, Enrollment)
   - HEDIS/quality measure calculations
   - PHI/PII handling patterns
   - Date logic (eligibility periods, service dates)

4. **COMPLEXITY ASSESSMENT**
   - Rate complexity: Simple / Medium / Complex
   - Identify potential conversion challenges
   - List dependencies on external datasets

5. **CONVERSION READINESS**
   - Recommended PySpark patterns for each transformation
   - Potential Fabric-specific optimizations

--- SOURCE CODE ---
`,
    2: `You are a PySpark conversion expert. Convert the SAS code to production-ready PySpark for Microsoft Fabric.

CRITICAL: Output ONLY the PySpark code wrapped in \`\`\`python code blocks. No explanations before or after.

REQUIREMENTS:
1. Use PySpark DataFrame API (not RDDs)
2. Follow Fabric Lakehouse patterns
3. Use Delta Lake for all table operations
4. Implement proper error handling with try/except
5. Add logging statements
6. Preserve all business logic exactly

CONVERSION RULES:
- DATA step SET → spark.read.table() or spark.read.format("delta")
- DATA step MERGE → df.join() with appropriate join type
- PROC SQL → spark.sql() or DataFrame operations
- SAS macros → Python functions with parameters
- SAS arrays → PySpark arrays or UDFs
- BY processing → groupBy() operations
- WHERE → filter() or where()
- OUTPUT → write.format("delta").saveAsTable()
- INTCK → months_between() or datediff()
- CATS/SUBSTR → concat(), substring()

HEALTHCARE STANDARDS:
- Use standard column naming (member_id, provider_npi, claim_id)
- Implement HEDIS measure logic accurately
- Handle date ranges for eligibility properly

OUTPUT FORMAT:
\`\`\`python
# Complete PySpark code here
from pyspark.sql import SparkSession
...
\`\`\`

--- ORIGINAL SOURCE CODE AND ANALYSIS ---
`,
    3: `You are a QA engineer specializing in data warehouse migration validation.

Generate comprehensive test cases for the PySpark conversion:

1. **UNIT TESTS**
   - Test each transformation function
   - Edge cases (nulls, empty datasets, boundary dates)
   - Data type validations

2. **INTEGRATION TESTS**
   - End-to-end pipeline tests
   - Multi-table join validations
   - Aggregation accuracy checks

3. **DATA RECONCILIATION**
   - Row count comparisons (SAS vs PySpark)
   - Sum/count validations for key metrics
   - Sample record comparisons

4. **HEALTHCARE-SPECIFIC TESTS**
   - Member eligibility logic validation
   - Claim adjudication rules
   - Provider attribution accuracy
   - HEDIS measure calculations

5. **PERFORMANCE BENCHMARKS**
   - Expected execution time
   - Resource utilization estimates
   - Optimization recommendations

Generate pytest test code and SQL validation queries.

--- PYSPARK CODE FROM STAGE 2 ---
`,
    4: `You are a Microsoft Fabric deployment specialist.

Generate Fabric deployment artifacts:

1. **NOTEBOOK CONFIGURATION**
   - Spark pool settings
   - Library dependencies
   - Environment variables

2. **PIPELINE DEFINITION**
   - Data Factory pipeline JSON
   - Trigger configuration
   - Error handling and retry logic

3. **LAKEHOUSE SETUP**
   - Table schemas (Delta format)
   - Partitioning strategy
   - Z-ordering recommendations

4. **MONITORING**
   - Log Analytics queries
   - Alert rules
   - Dashboard metrics

5. **DEPLOYMENT SCRIPT**
   - PowerShell/CLI commands
   - CI/CD pipeline YAML

--- VALIDATED CODE FROM STAGE 3 ---
`
  },
  informatica: {
    1: `You are an Informatica PowerCenter analysis expert for healthcare data warehouse migration to Microsoft Fabric.

ANALYZE the following Informatica mapping XML and provide:

1. **MAPPING STRUCTURE**
   - Source definitions and connections
   - Target definitions
   - Transformation sequence (data flow)

2. **TRANSFORMATION INVENTORY**
   - Source Qualifier (SQ) - SQL overrides, filters, joins
   - Expression (EXP) - calculated fields, data conversions
   - Lookup (LKP) - reference data, caching strategy
   - Aggregator (AGG) - grouping, aggregate functions
   - Joiner (JNR) - join conditions, join types
   - Filter (FIL) - filter conditions
   - Router (RTR) - routing logic
   - Update Strategy (UPD) - insert/update/delete logic
   - Sequence Generator (SEQ) - surrogate keys

3. **HEALTHCARE CONTEXT**
   - Member/Provider/Claim transformations
   - Eligibility processing logic
   - Claims adjudication rules
   - PHI masking or encryption

4. **COMPLEXITY ASSESSMENT**
   - Number of transformations
   - Complex lookup chains
   - SCD Type 2 patterns
   - Error handling logic

5. **CONVERSION MAPPING**
   - Map each INFA transformation to PySpark equivalent
   - Identify Fabric Data Factory activities needed

--- SOURCE XML ---
`,
    2: `You are a PySpark conversion expert. Convert the analyzed Informatica mapping to production-ready PySpark for Microsoft Fabric.

INFORMATICA TO PYSPARK MAPPING:
- Source Qualifier → spark.read + SQL or filter
- Expression → withColumn + expr/UDF
- Lookup → broadcast join or map-side join
- Aggregator → groupBy().agg()
- Joiner → join() with condition
- Filter → filter() or where()
- Router → when().otherwise() with multiple outputs
- Update Strategy → merge into Delta table
- Sequence Generator → monotonically_increasing_id() or row_number()
- Sorter → orderBy()
- Rank → row_number().over(Window)

REQUIREMENTS:
1. Preserve exact transformation logic
2. Use Delta Lake merge for SCD Type 2
3. Implement lookup caching with broadcast
4. Handle null values as Informatica does
5. Maintain data lineage comments

HEALTHCARE STANDARDS:
- Standard column naming conventions
- Proper date handling for eligibility
- Claim status mapping

Generate complete PySpark notebook code.

--- ANALYSIS FROM STAGE 1 ---
`,
    3: `You are a QA engineer validating Informatica to PySpark migration.

Generate comprehensive test cases:

1. **TRANSFORMATION TESTS**
   - Test each transformation equivalent
   - Verify lookup accuracy
   - Validate aggregation results

2. **DATA QUALITY TESTS**
   - Null handling validation
   - Data type consistency
   - Referential integrity

3. **RECONCILIATION QUERIES**
   - Source to target row counts
   - Checksum validations
   - Key metric comparisons

4. **INFORMATICA-SPECIFIC**
   - Update Strategy validation (IUD flags)
   - SCD Type 2 history accuracy
   - Sequence generator continuity

5. **PERFORMANCE COMPARISON**
   - Informatica session stats vs Spark metrics
   - Resource utilization comparison

--- PYSPARK CODE FROM STAGE 2 ---
`,
    4: `You are a Microsoft Fabric deployment specialist for Informatica migrations.

Generate Fabric deployment artifacts:

1. **NOTEBOOK STRUCTURE**
   - Modular notebook design
   - Reusable transformation functions
   - Configuration management

2. **DATA FACTORY PIPELINE**
   - Pipeline JSON matching Informatica workflow
   - Parameterization
   - Dependencies and sequencing

3. **DELTA LAKE DESIGN**
   - Table DDL with merge schema
   - SCD Type 2 table structure
   - Partition strategy

4. **OPERATIONAL RUNBOOK**
   - Deployment checklist
   - Rollback procedures
   - Monitoring setup

--- VALIDATED CODE FROM STAGE 3 ---
`
  },
  ssis: {
    1: `You are an SSIS package analysis expert for healthcare data warehouse migration to Microsoft Fabric.

ANALYZE the following SSIS DTSX package and provide:

1. **PACKAGE STRUCTURE**
   - Control Flow tasks and sequence
   - Data Flow components
   - Event handlers
   - Variables and parameters

2. **CONTROL FLOW INVENTORY**
   - Execute SQL Tasks
   - Data Flow Tasks
   - Script Tasks
   - For/Foreach Loop Containers
   - Sequence Containers
   - Precedence constraints

3. **DATA FLOW COMPONENTS**
   - Sources (OLE DB, Flat File, Excel)
   - Transformations (Derived Column, Lookup, Conditional Split)
   - Destinations (OLE DB, Flat File)
   - Error outputs

4. **HEALTHCARE CONTEXT**
   - EDI file processing (837, 835, 270/271)
   - Member enrollment loads
   - Claims processing logic
   - Provider data integration

5. **CONVERSION MAPPING**
   - Control Flow → Data Factory activities
   - Data Flow → PySpark transformations
   - Variables → Pipeline parameters

--- SOURCE DTSX ---
`,
    2: `You are a PySpark/Data Factory conversion expert. Convert the analyzed SSIS package to Microsoft Fabric.

SSIS TO FABRIC MAPPING:

Control Flow:
- Execute SQL Task → Notebook activity or Script activity
- Data Flow Task → PySpark notebook
- For Loop → ForEach activity or Python loop
- Sequence Container → Pipeline with activities
- Script Task → Python/PySpark code

Data Flow:
- OLE DB Source → spark.read.jdbc or spark.read.table
- Flat File Source → spark.read.csv/text
- Derived Column → withColumn + expr
- Lookup → join with broadcast
- Conditional Split → filter or when/otherwise
- Multicast → cache + multiple writes
- Union All → union()
- Sort → orderBy()
- OLE DB Destination → write to Delta table

REQUIREMENTS:
1. Generate both Pipeline JSON and PySpark code
2. Preserve error handling logic
3. Implement logging equivalent to SSIS
4. Handle package variables as parameters

--- ANALYSIS FROM STAGE 1 ---
`,
    3: `You are a QA engineer validating SSIS to Fabric migration.

Generate comprehensive test cases:

1. **CONTROL FLOW TESTS**
   - Task execution sequence
   - Precedence constraint logic
   - Loop iteration validation

2. **DATA FLOW TESTS**
   - Row count at each stage
   - Transformation accuracy
   - Error row handling

3. **INTEGRATION TESTS**
   - End-to-end package execution
   - Cross-package dependencies
   - Scheduling validation

4. **SSIS-SPECIFIC**
   - Variable value tests
   - Expression evaluation
   - Event handler triggers

--- PYSPARK CODE FROM STAGE 2 ---
`,
    4: `You are a Microsoft Fabric deployment specialist for SSIS migrations.

Generate deployment artifacts:

1. **DATA FACTORY PIPELINE**
   - Complete pipeline JSON
   - Linked services
   - Datasets
   - Triggers

2. **PYSPARK NOTEBOOKS**
   - Modular notebook per Data Flow
   - Shared utilities notebook
   - Configuration notebook

3. **DEPLOYMENT AUTOMATION**
   - ARM templates
   - PowerShell scripts
   - Terraform (optional)

4. **MIGRATION CHECKLIST**
   - Pre-migration steps
   - Cutover plan
   - Validation steps
   - Rollback procedure

--- VALIDATED CODE FROM STAGE 3 ---
`
  },
  sql: {
    1: `You are a SQL Server Data Warehouse analysis expert for migration to Microsoft Fabric Lakehouse.

ANALYZE the following SQL Server objects and provide:

1. **SCHEMA ANALYSIS**
   - Tables, views, stored procedures, functions
   - Primary keys, foreign keys, indexes
   - Partitioning schemes

2. **DATA WAREHOUSE PATTERNS**
   - Dimension tables (SCD Type 1/2)
   - Fact tables
   - Bridge/junction tables
   - Staging tables

3. **ETL LOGIC**
   - Stored procedure logic
   - MERGE statements
   - Cursor operations
   - Temp table usage

4. **HEALTHCARE CONTEXT**
   - Member dimensions
   - Provider dimensions
   - Claim facts
   - Eligibility snapshots

5. **MEDALLION ARCHITECTURE MAPPING**
   - Bronze layer (raw ingestion)
   - Silver layer (cleansed/conformed)
   - Gold layer (aggregated/mart)

--- SOURCE SQL ---
`,
    2: `You are a Fabric Lakehouse architect. Convert SQL Server DW to Medallion architecture.

CONVERSION APPROACH:

Tables:
- SQL Tables → Delta Tables in Lakehouse
- Clustered indexes → Z-ORDER BY
- Partitions → Delta partitioning
- Columnstore → Delta with optimize

Stored Procedures:
- T-SQL logic → PySpark or Spark SQL
- Cursors → DataFrame operations
- Temp tables → Cached DataFrames
- MERGE → Delta MERGE

Views:
- Views → Lakehouse views or notebooks
- Materialized views → Delta tables with refresh

MEDALLION DESIGN:
- Bronze: Raw ingestion with schema evolution
- Silver: Cleansed with data quality rules
- Gold: Business-ready aggregations

Generate PySpark code and Delta table DDL.

--- ANALYSIS FROM STAGE 1 ---
`,
    3: `You are a QA engineer validating SQL Server to Fabric migration.

Generate comprehensive test cases:

1. **SCHEMA VALIDATION**
   - Column mapping verification
   - Data type compatibility
   - Constraint preservation

2. **DATA VALIDATION**
   - Full table comparisons
   - Aggregation checks
   - Referential integrity

3. **STORED PROCEDURE TESTS**
   - Logic equivalence
   - Parameter handling
   - Error scenarios

4. **PERFORMANCE TESTS**
   - Query execution plans
   - Resource utilization
   - Concurrency tests

--- PYSPARK CODE FROM STAGE 2 ---
`,
    4: `You are a Microsoft Fabric deployment specialist.

Generate deployment artifacts for SQL Server migration:

1. **LAKEHOUSE SETUP**
   - Workspace configuration
   - Lakehouse creation script
   - Schema deployment

2. **DATA PIPELINE**
   - Initial load pipeline
   - Incremental load pipeline
   - Full refresh pipeline

3. **SEMANTIC MODEL**
   - Power BI dataset definition
   - Relationships
   - Measures

4. **CUTOVER PLAN**
   - Parallel run strategy
   - Validation checkpoints
   - Go-live checklist

--- VALIDATED CODE FROM STAGE 3 ---
`
  }
};

const STAGE_NAMES = [
  'Assessment & Analysis',
  'Code Conversion',
  'Testing & Validation',
  'Fabric Deployment'
];

const PLATFORM_COLORS: Record<string, string> = {
  sas: '#0078D4',
  informatica: '#00897B',
  ssis: '#5C2D91',
  sql: '#CC2927'
};

const PLATFORM_LABELS: Record<string, string> = {
  sas: 'SAS Programs',
  informatica: 'Informatica Jobs',
  ssis: 'SSIS Packages',
  sql: 'SQL Server DW'
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function Home() {
  // Tab state
  const [activeTab, setActiveTab] = useState<'workflow' | 'deploy'>('workflow');
  
  // Sample files state
  const [samples, setSamples] = useState<SampleFile[]>([]);
  const [loadingSamples, setLoadingSamples] = useState(false);
  
  // Agent workflow state
  const [jobs, setJobs] = useState<AgentJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Fabric deployment state
  const [fabricStatus, setFabricStatus] = useState<{
    deploying: boolean;
    notebookId?: string;
    notebookUrl?: string;
    error?: string;
    message?: string;
  }>({ deploying: false });
  
  // Prompt editing state
  const [editingPrompts, setEditingPrompts] = useState<Record<string, Record<number, string>>>({...DEFAULT_PROMPTS});
  const [promptFilter, setPromptFilter] = useState({ platform: 'all', stage: 'all' });
  
  // File upload state
  const [dragOver, setDragOver] = useState(false);

  // Get selected job
  const selectedJob = jobs.find(j => j.id === selectedJobId) || null;

  // ============================================================================
  // LOAD SAMPLES FROM AZURE BLOB
  // ============================================================================
  
  useEffect(() => {
    loadSamples();
  }, []);

  const loadSamples = async () => {
    setLoadingSamples(true);
    try {
      const response = await fetch('/api/blob');
      const data = await response.json();
      
      // Flatten nested structure: samples.sas.simple[], samples.informatica.medium[], etc.
      if (data.samples) {
        const flatSamples: SampleFile[] = [];
        for (const workstream of Object.keys(data.samples)) {
          for (const complexity of Object.keys(data.samples[workstream])) {
            for (const sample of data.samples[workstream][complexity]) {
              flatSamples.push({
                name: sample.name || sample.id,
                path: sample.path || sample.fullPath,
                workstream: workstream,
                complexity: complexity,
                fullPath: sample.fullPath || sample.path,
                ...sample
              });
            }
          }
        }
        setSamples(flatSamples);
        console.log('[Samples] Loaded', flatSamples.length, 'samples');
      } else if (data.files) {
        // Legacy flat array format
        setSamples(data.files);
      }
    } catch (error) {
      console.error('Failed to load samples:', error);
    } finally {
      setLoadingSamples(false);
    }
  };

  // ============================================================================
  // JOB MANAGEMENT
  // ============================================================================

  const createJob = (platform: AgentJob['platform'], sourceCode: string, fileName: string) => {
    const job: AgentJob = {
      id: `job-${Date.now()}`,
      name: `${PLATFORM_LABELS[platform]} - ${fileName}`,
      platform,
      sourceCode,
      fileName,
      createdAt: new Date().toISOString(),
      currentStage: 1,
      stages: {
        1: { prompt: editingPrompts[platform]?.[1] || DEFAULT_PROMPTS[platform][1], output: null, status: 'pending' },
        2: { prompt: editingPrompts[platform]?.[2] || DEFAULT_PROMPTS[platform][2], output: null, status: 'pending' },
        3: { prompt: editingPrompts[platform]?.[3] || DEFAULT_PROMPTS[platform][3], output: null, status: 'pending' },
        4: { prompt: editingPrompts[platform]?.[4] || DEFAULT_PROMPTS[platform][4], output: null, status: 'pending' },
      }
    };
    setJobs(prev => [...prev, job]);
    setSelectedJobId(job.id);
    return job;
  };

  const updateJobStage = (jobId: string, stageNum: number, updates: Partial<AgentJob['stages'][number]>) => {
    setJobs(prev => prev.map(job => {
      if (job.id !== jobId) return job;
      return {
        ...job,
        stages: {
          ...job.stages,
          [stageNum]: { ...job.stages[stageNum], ...updates }
        }
      };
    }));
  };

  const updateJobPrompt = (jobId: string, stageNum: number, newPrompt: string) => {
    updateJobStage(jobId, stageNum, { prompt: newPrompt });
  };

  // ============================================================================
  // AGENT PIPELINE - REAL GEMINI CALLS
  // ============================================================================

  const runStage = async (jobId: string, stageNum: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    setIsProcessing(true);
    updateJobStage(jobId, stageNum, { status: 'running' });

    try {
      // Build context from previous stages
      let context = '';
      if (stageNum === 1) {
        context = job.sourceCode;
      } else {
        // ALWAYS include original source code first
        context = `\n\n=== ORIGINAL SOURCE CODE ===\n${job.sourceCode}`;
        // Then chain outputs from previous stages
        for (let i = 1; i < stageNum; i++) {
          const stageOutput = job.stages[i]?.output;
          if (stageOutput?.text) {
            context += `\n\n=== STAGE ${i} OUTPUT ===\n${stageOutput.text}`;
          }
        }
      }

      // Get the prompt (potentially edited by user)
      const prompt = job.stages[stageNum].prompt;
      const fullPrompt = prompt + '\n' + context;

      // Call Gemini API with sourceCode for context loading
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          stage: stageNum,
          platform: job.platform,
          sourceCode: job.sourceCode  // Pass source for context retrieval
        })
      });

      const data = await response.json();

      if (data.success) {
        updateJobStage(jobId, stageNum, {
          status: 'completed',
          output: {
            text: data.output,
            timestamp: new Date().toISOString(),
            tokens: { prompt: data.usage?.promptTokens || 0, output: data.usage?.outputTokens || 0 },
            confidence: data.confidence,  // Store confidence score
            contextUsed: data.contextUsed  // Store context indicators
          }
        });

        // Auto-advance to next stage
        setJobs(prev => prev.map(j => j.id === jobId ? { ...j, currentStage: Math.min(stageNum + 1, 4) } : j));
      } else {
        throw new Error(data.error || 'API call failed');
      }
    } catch (error) {
      console.error('Stage execution error:', error);
      updateJobStage(jobId, stageNum, {
        status: 'error',
        error: String(error)
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const runAllStages = async (jobId: string) => {
    for (let stage = 1; stage <= 4; stage++) {
      await runStage(jobId, stage);
      // Small delay between stages
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  };

  // ============================================================================
  // FILE HANDLING
  // ============================================================================

  const handleFileUpload = async (files: FileList, platform: AgentJob['platform']) => {
    for (const file of Array.from(files)) {
      const content = await file.text();
      createJob(platform, content, file.name);
    }
  };

  const handleSampleSelect = async (sample: SampleFile, platform: AgentJob['platform']) => {
    try {
      console.log('[UI] Loading sample:', sample.fullPath);
      // Fixed: Use correct API parameters (action=fetch&path=...)
      const response = await fetch(`/api/blob?action=fetch&path=${encodeURIComponent(sample.fullPath)}`);
      const data = await response.json();
      console.log('[UI] Sample response:', data.success, data.content?.length || 0, 'bytes');
      if (data.content) {
        createJob(platform, data.content, sample.name);
      } else {
        console.error('[UI] No content in response:', data);
        alert('Failed to load sample content. Check console for details.');
      }
    } catch (error) {
      console.error('[UI] Failed to load sample:', error);
      alert('Failed to load sample. Check console for details.');
    }
  };

  // ============================================================================
  // FABRIC DEPLOYMENT
  // ============================================================================

  const deployToFabric = async (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;
    
    // Get the PySpark code from Stage 2
    const pysparkCode = job.stages[2]?.output?.text;
    if (!pysparkCode) {
      setFabricStatus({ deploying: false, error: 'No PySpark code found. Run Stage 2 first.' });
      return;
    }
    
    setFabricStatus({ deploying: true, message: 'Deploying to Microsoft Fabric...' });
    
    try {
      const notebookName = `JHP_${job.platform.toUpperCase()}_${job.fileName.replace(/\.[^.]+$/, '')}_${Date.now()}`;
      
      const response = await fetch('/api/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'deploy',
          notebookName,
          pysparkCode
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setFabricStatus({
          deploying: false,
          notebookId: data.notebookId,
          notebookUrl: data.fabricUrl,
          message: `✅ Deployed: ${data.notebookName}`
        });
      } else {
        setFabricStatus({
          deploying: false,
          error: data.error || 'Deployment failed',
          message: data.howToFix ? data.howToFix.join('\n') : undefined
        });
      }
    } catch (error) {
      setFabricStatus({
        deploying: false,
        error: error instanceof Error ? error.message : 'Deployment failed'
      });
    }
  };

  const runFabricNotebook = async (notebookId: string) => {
    setFabricStatus(prev => ({ ...prev, message: 'Starting notebook execution...' }));
    
    try {
      const response = await fetch('/api/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'run',
          notebookId
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setFabricStatus(prev => ({
          ...prev,
          message: `🚀 Notebook running! Job ID: ${data.jobId}`
        }));
      } else {
        setFabricStatus(prev => ({
          ...prev,
          error: data.error || 'Failed to run notebook'
        }));
      }
    } catch (error) {
      setFabricStatus(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to run notebook'
      }));
    }
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderWorkflowTab = () => (
    <div style={{ display: 'flex', gap: '20px', height: 'calc(100vh - 140px)' }}>
      {/* Left Panel - Job List & Creation */}
      <div style={{ width: '300px', borderRight: '1px solid #e0e0e0', paddingRight: '20px', overflowY: 'auto' }}>
        <h3 style={{ marginBottom: '15px', color: '#333' }}>Migration Jobs</h3>
        
        {/* Platform Selection for New Job */}
        <div style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>Create New Job:</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {(['sas', 'informatica', 'ssis', 'sql'] as const).map(platform => (
              <button
                key={platform}
                onClick={() => document.getElementById(`file-input-${platform}`)?.click()}
                style={{
                  padding: '10px',
                  border: '2px dashed ' + PLATFORM_COLORS[platform],
                  borderRadius: '8px',
                  background: 'white',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: PLATFORM_COLORS[platform]
                }}
              >
                + {platform.toUpperCase()}
                <input
                  id={`file-input-${platform}`}
                  type="file"
                  style={{ display: 'none' }}
                  accept={platform === 'sas' ? '.sas' : platform === 'informatica' ? '.xml' : platform === 'ssis' ? '.dtsx' : '.sql'}
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files, platform)}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Sample Files */}
        <div style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>Or select a sample:</p>
          {loadingSamples ? (
            <p style={{ fontSize: '12px', color: '#999' }}>Loading samples...</p>
          ) : samples.length === 0 ? (
            <p style={{ fontSize: '11px', color: '#999', fontStyle: 'italic' }}>No samples available</p>
          ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {(['sas', 'informatica', 'ssis'] as const).map(platform => {
                const platformSamples = samples.filter(s => s.workstream === platform);
                if (platformSamples.length === 0) return null;
                
                // Group by complexity
                const byComplexity = {
                  simple: platformSamples.filter(s => s.complexity === 'simple'),
                  medium: platformSamples.filter(s => s.complexity === 'medium'),
                  complex: platformSamples.filter(s => s.complexity === 'complex')
                };
                
                return (
                  <div key={platform} style={{ marginBottom: '12px' }}>
                    <p style={{ 
                      fontSize: '11px', 
                      fontWeight: 600, 
                      color: PLATFORM_COLORS[platform],
                      marginBottom: '6px',
                      borderBottom: `2px solid ${PLATFORM_COLORS[platform]}`,
                      paddingBottom: '4px'
                    }}>
                      {platform.toUpperCase()} ({platformSamples.length})
                    </p>
                    {(['simple', 'medium', 'complex'] as const).map(complexity => {
                      const complexitySamples = byComplexity[complexity];
                      if (complexitySamples.length === 0) return null;
                      return (
                        <div key={complexity} style={{ marginBottom: '6px' }}>
                          <p style={{ 
                            fontSize: '10px', 
                            color: complexity === 'simple' ? '#4CAF50' : complexity === 'medium' ? '#FF9800' : '#f44336',
                            marginBottom: '3px',
                            textTransform: 'capitalize'
                          }}>
                            {complexity} ({complexitySamples.length})
                          </p>
                          {complexitySamples.map(sample => (
                            <button
                              key={sample.fullPath}
                              onClick={() => handleSampleSelect(sample, platform)}
                              style={{
                                display: 'block',
                                width: '100%',
                                padding: '5px 8px',
                                marginBottom: '3px',
                                border: '1px solid #e0e0e0',
                                borderRadius: '4px',
                                background: (sample as any).isHero ? '#FFF3E0' : 'white',
                                cursor: 'pointer',
                                fontSize: '10px',
                                textAlign: 'left',
                                color: '#333'
                              }}
                            >
                              {(sample as any).isHero && <span style={{ color: '#FF9800', marginRight: '4px' }}>⭐</span>}
                              {sample.name || sample.id}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Job List */}
        <div>
          <p style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>Active Jobs:</p>
          {jobs.length === 0 ? (
            <p style={{ fontSize: '12px', color: '#999', fontStyle: 'italic' }}>No jobs yet. Upload a file or select a sample.</p>
          ) : (
            jobs.map(job => (
              <div
                key={job.id}
                onClick={() => setSelectedJobId(job.id)}
                style={{
                  padding: '12px',
                  marginBottom: '8px',
                  border: selectedJobId === job.id ? `2px solid ${PLATFORM_COLORS[job.platform]}` : '1px solid #e0e0e0',
                  borderRadius: '8px',
                  background: selectedJobId === job.id ? '#f5f5f5' : 'white',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: PLATFORM_COLORS[job.platform],
                    color: 'white',
                    fontSize: '10px',
                    fontWeight: 600
                  }}>
                    {job.platform.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 500 }}>{job.fileName}</span>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[1, 2, 3, 4].map(stage => (
                    <div
                      key={stage}
                      style={{
                        width: '20px',
                        height: '4px',
                        borderRadius: '2px',
                        background: job.stages[stage]?.status === 'completed' ? '#4CAF50' 
                          : job.stages[stage]?.status === 'running' ? '#2196F3'
                          : job.stages[stage]?.status === 'error' ? '#f44336'
                          : '#e0e0e0'
                      }}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Panel - Stage Details */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {!selectedJob ? (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            color: '#999'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
              <p>Select a job or create a new one to start the migration workflow</p>
            </div>
          </div>
        ) : (
          <div>
            {/* Job Header */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '20px',
              padding: '15px',
              background: '#f5f5f5',
              borderRadius: '8px'
            }}>
              <div>
                <h3 style={{ margin: 0, marginBottom: '4px' }}>{selectedJob.fileName}</h3>
                <span style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  background: PLATFORM_COLORS[selectedJob.platform],
                  color: 'white',
                  fontSize: '11px',
                  fontWeight: 600
                }}>
                  {PLATFORM_LABELS[selectedJob.platform]}
                </span>
              </div>
              <button
                onClick={() => runAllStages(selectedJob.id)}
                disabled={isProcessing}
                style={{
                  padding: '10px 20px',
                  background: isProcessing ? '#ccc' : '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: isProcessing ? 'not-allowed' : 'pointer',
                  fontWeight: 600
                }}
              >
                {isProcessing ? '⏳ Processing...' : '▶️ Run All Stages'}
              </button>
            </div>

            {/* Stage Cards */}
            {[1, 2, 3, 4].map(stageNum => {
              const stage = selectedJob.stages[stageNum];
              return (
                <div
                  key={stageNum}
                  style={{
                    marginBottom: '20px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}
                >
                  {/* Stage Header */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: stage.status === 'completed' ? '#e8f5e9'
                      : stage.status === 'running' ? '#e3f2fd'
                      : stage.status === 'error' ? '#ffebee'
                      : '#f5f5f5'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: PLATFORM_COLORS[selectedJob.platform],
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 600,
                        fontSize: '14px'
                      }}>
                        {stageNum}
                      </span>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '14px' }}>{STAGE_NAMES[stageNum - 1]}</h4>
                        <span style={{ fontSize: '11px', color: '#666' }}>
                          {stage.status === 'completed' && stage.output?.tokens && 
                            `${stage.output.tokens.prompt + stage.output.tokens.output} tokens`}
                          {stage.status === 'completed' && stage.output?.confidence && (
                            <span style={{ 
                              marginLeft: '8px',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              background: stage.output.confidence.score >= 0.75 ? '#4CAF50' 
                                : stage.output.confidence.score >= 0.5 ? '#FF9800' 
                                : '#f44336',
                              color: 'white',
                              fontWeight: 600
                            }}>
                              {stage.output.confidence.percentage} confidence
                            </span>
                          )}
                          {stage.status === 'completed' && stage.output?.contextUsed && (
                            <span style={{ marginLeft: '8px', fontSize: '10px', color: '#999' }}>
                              {stage.output.contextUsed.examples && '📚'}
                              {stage.output.contextUsed.dictionary && '📖'}
                              {stage.output.contextUsed.gotchas && '⚠️'}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        background: stage.status === 'completed' ? '#4CAF50'
                          : stage.status === 'running' ? '#2196F3'
                          : stage.status === 'error' ? '#f44336'
                          : '#9e9e9e',
                        color: 'white'
                      }}>
                        {stage.status.toUpperCase()}
                      </span>
                      <button
                        onClick={() => runStage(selectedJob.id, stageNum)}
                        disabled={isProcessing || (stageNum > 1 && selectedJob.stages[stageNum - 1]?.status !== 'completed')}
                        style={{
                          padding: '4px 12px',
                          background: '#2196F3',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          opacity: (isProcessing || (stageNum > 1 && selectedJob.stages[stageNum - 1]?.status !== 'completed')) ? 0.5 : 1
                        }}
                      >
                        ▶️ Run
                      </button>
                    </div>
                  </div>

                  {/* Editable Prompt */}
                  <div style={{ padding: '16px', borderBottom: '1px solid #e0e0e0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ fontSize: '12px', fontWeight: 600, color: '#333' }}>
                        📝 Prompt (Editable)
                      </label>
                      <button
                        onClick={() => updateJobPrompt(selectedJob.id, stageNum, DEFAULT_PROMPTS[selectedJob.platform][stageNum])}
                        style={{
                          padding: '2px 8px',
                          background: '#f5f5f5',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '10px'
                        }}
                      >
                        Reset to Default
                      </button>
                    </div>
                    <textarea
                      value={stage.prompt}
                      onChange={(e) => updateJobPrompt(selectedJob.id, stageNum, e.target.value)}
                      style={{
                        width: '100%',
                        height: '120px',
                        padding: '10px',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontFamily: 'monospace',
                        resize: 'vertical'
                      }}
                    />
                  </div>

                  {/* Stage Output */}
                  {stage.output && (
                    <div style={{ padding: '16px', background: '#fafafa' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#333' }}>
                          ✅ Output
                        </label>
                        <button
                          onClick={() => navigator.clipboard.writeText(stage.output?.text || '')}
                          style={{
                            padding: '2px 8px',
                            background: '#e3f2fd',
                            border: '1px solid #2196F3',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '10px',
                            color: '#2196F3'
                          }}
                        >
                          📋 Copy
                        </button>
                      </div>
                      <pre style={{
                        width: '100%',
                        maxHeight: '300px',
                        overflow: 'auto',
                        padding: '10px',
                        background: 'white',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontFamily: 'monospace',
                        whiteSpace: 'pre-wrap',
                        margin: 0
                      }}>
                        {stage.output.text}
                      </pre>
                      
                      {/* Confidence Recommendations */}
                      {stage.output.confidence?.recommendations && stage.output.confidence.recommendations.length > 0 && (
                        <div style={{
                          marginTop: '10px',
                          padding: '10px',
                          background: stage.output.confidence.score >= 0.75 ? '#E8F5E9' 
                            : stage.output.confidence.score >= 0.5 ? '#FFF3E0' 
                            : '#FFEBEE',
                          borderRadius: '6px',
                          border: `1px solid ${stage.output.confidence.score >= 0.75 ? '#4CAF50' 
                            : stage.output.confidence.score >= 0.5 ? '#FF9800' 
                            : '#f44336'}`
                        }}>
                          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 600 }}>
                            📊 Confidence Analysis ({stage.output.confidence.percentage})
                          </p>
                          {stage.output.confidence.recommendations.map((rec, i) => (
                            <p key={i} style={{ margin: '4px 0', fontSize: '11px', color: '#555' }}>
                              {rec}
                            </p>
                          ))}
                        </div>
                      )}
                      
                      {/* ========== FABRIC-READY CODE PANEL - Stage 2 Only ========== */}
                      {stageNum === 2 && stage.status === 'completed' && stage.output?.text && (
                        <div style={{
                          marginTop: '15px',
                          border: '2px solid #0078D4',
                          borderRadius: '8px',
                          overflow: 'hidden'
                        }}>
                          {/* Header */}
                          <div style={{
                            background: 'linear-gradient(135deg, #0078D4 0%, #00BCF2 100%)',
                            padding: '12px 15px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <span style={{ color: 'white', fontWeight: 600, fontSize: '14px' }}>
                              📓 Fabric-Ready PySpark Code
                            </span>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                onClick={() => {
                                  // Extract code from markdown code blocks
                                  const text = stage.output?.text || '';
                                  const codeMatch = text.match(/```python([\s\S]*?)```/);
                                  const code = codeMatch ? codeMatch[1].trim() : text;
                                  navigator.clipboard.writeText(code);
                                  alert('✅ PySpark code copied to clipboard!\n\nPaste into a Fabric Notebook.');
                                }}
                                style={{
                                  padding: '6px 12px',
                                  background: 'white',
                                  color: '#0078D4',
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                  fontSize: '12px'
                                }}
                              >
                                📋 Copy Code
                              </button>
                            </div>
                          </div>
                          
                          {/* Code Display */}
                          <pre style={{
                            margin: 0,
                            padding: '15px',
                            background: '#1e1e1e',
                            color: '#d4d4d4',
                            fontSize: '12px',
                            fontFamily: 'Consolas, Monaco, monospace',
                            maxHeight: '400px',
                            overflow: 'auto',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {(() => {
                              const text = stage.output?.text || '';
                              const codeMatch = text.match(/```python([\s\S]*?)```/);
                              return codeMatch ? codeMatch[1].trim() : text;
                            })()}
                          </pre>
                          
                          {/* Instructions */}
                          <div style={{
                            padding: '12px 15px',
                            background: '#f0f6ff',
                            borderTop: '1px solid #0078D4',
                            fontSize: '12px',
                            color: '#333'
                          }}>
                            <strong>To deploy in Fabric:</strong>
                            <ol style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
                              <li>Go to <a href="https://app.fabric.microsoft.com" target="_blank" rel="noopener noreferrer" style={{ color: '#0078D4' }}>app.fabric.microsoft.com</a></li>
                              <li>Open your workspace: <strong>JHP-Demo</strong></li>
                              <li>Click <strong>+ New → Notebook</strong></li>
                              <li>Paste the code above</li>
                              <li>Click <strong>▶ Run All</strong></li>
                            </ol>
                          </div>
                        </div>
                      )}
                      
                      {/* Deploy to Fabric Button - Show after Stage 2 (Conversion) */}
                      {stageNum === 2 && stage.status === 'completed' && (
                        <div style={{
                          marginTop: '15px',
                          padding: '15px',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          borderRadius: '8px',
                          color: 'white'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <span style={{ fontWeight: 600, fontSize: '14px' }}>
                              🚀 Deploy to Microsoft Fabric
                            </span>
                            <button
                              onClick={() => deployToFabric(selectedJob.id)}
                              disabled={fabricStatus.deploying}
                              style={{
                                padding: '8px 20px',
                                background: fabricStatus.deploying ? '#9e9e9e' : '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: fabricStatus.deploying ? 'not-allowed' : 'pointer',
                                fontWeight: 600,
                                fontSize: '13px'
                              }}
                            >
                              {fabricStatus.deploying ? '⏳ Deploying...' : '📤 Deploy Notebook'}
                            </button>
                          </div>
                          
                          {/* Fabric Status Messages */}
                          {fabricStatus.message && (
                            <p style={{ margin: '8px 0 0 0', fontSize: '12px', opacity: 0.9 }}>
                              {fabricStatus.message}
                            </p>
                          )}
                          
                          {fabricStatus.error && (
                            <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#ffcdd2' }}>
                              ❌ {fabricStatus.error}
                            </p>
                          )}
                          
                          {/* Success - Show link and Run button */}
                          {fabricStatus.notebookUrl && (
                            <div style={{ marginTop: '10px' }}>
                              <a 
                                href={fabricStatus.notebookUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                style={{ 
                                  color: '#90caf9', 
                                  textDecoration: 'underline',
                                  fontSize: '12px',
                                  marginRight: '15px'
                                }}
                              >
                                📓 Open in Fabric
                              </a>
                              {fabricStatus.notebookId && (
                                <button
                                  onClick={() => runFabricNotebook(fabricStatus.notebookId!)}
                                  style={{
                                    padding: '4px 12px',
                                    background: '#2196F3',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '11px'
                                  }}
                                >
                                  ▶️ Run Notebook
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Error Display */}
                  {stage.error && (
                    <div style={{ padding: '16px', background: '#ffebee' }}>
                      <p style={{ margin: 0, color: '#c62828', fontSize: '12px' }}>
                        ❌ Error: {stage.error}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderDeployTab = () => {
    // Find jobs with completed Stage 2 (have PySpark code ready)
    const deployableJobs = jobs.filter(j => j.stages[2]?.status === 'completed' && j.stages[2]?.output?.text);
    
    return (
      <div style={{ padding: '24px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ margin: '0 0 8px 0', color: '#1a237e' }}>🚀 Deploy to Microsoft Fabric</h2>
          <p style={{ color: '#666', margin: 0 }}>
            Deploy converted PySpark code directly to your Fabric workspace as notebooks.
          </p>
        </div>

        {/* Fabric Workspace Info */}
        <div style={{
          padding: '16px',
          background: 'linear-gradient(135deg, #0078D4 0%, #00BCF2 100%)',
          borderRadius: '8px',
          color: 'white',
          marginBottom: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <span style={{ fontSize: '24px' }}>📓</span>
            <div>
              <p style={{ margin: 0, fontWeight: 600 }}>Target Workspace: JHP-Demo</p>
              <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.9 }}>
                Notebooks will be created in your Fabric Lakehouse
              </p>
            </div>
          </div>
          <a 
            href="https://app.fabric.microsoft.com/groups/95703290-3108-4733-bd00-88f658f0fe9f"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'white', fontSize: '12px' }}
          >
            Open Workspace in Fabric →
          </a>
        </div>

        {/* Deployable Jobs */}
        <h3 style={{ marginBottom: '16px' }}>Ready to Deploy ({deployableJobs.length})</h3>
        
        {deployableJobs.length === 0 ? (
          <div style={{
            padding: '40px',
            textAlign: 'center',
            background: '#f5f5f5',
            borderRadius: '8px',
            color: '#666'
          }}>
            <p style={{ fontSize: '16px', marginBottom: '8px' }}>No jobs ready for deployment</p>
            <p style={{ fontSize: '13px' }}>
              Complete Stage 2 (Code Conversion) in the Agent Workflow tab first.
            </p>
            <button
              onClick={() => setActiveTab('workflow')}
              style={{
                marginTop: '16px',
                padding: '10px 20px',
                background: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Go to Agent Workflow →
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {deployableJobs.map(job => {
              const confidence = job.stages[2]?.output?.confidence;
              return (
                <div
                  key={job.id}
                  style={{
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}
                >
                  {/* Job Header */}
                  <div style={{
                    padding: '16px',
                    background: '#f8f9fa',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{
                        padding: '4px 10px',
                        background: PLATFORM_COLORS[job.platform],
                        color: 'white',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 600
                      }}>
                        {job.platform.toUpperCase()}
                      </span>
                      <div>
                        <p style={{ margin: 0, fontWeight: 600 }}>{job.fileName}</p>
                        <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#666' }}>
                          Converted: {new Date(job.stages[2]?.output?.timestamp || '').toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {confidence && (
                      <span style={{
                        padding: '6px 12px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: 600,
                        background: confidence.score >= 0.75 ? '#E8F5E9' : confidence.score >= 0.5 ? '#FFF3E0' : '#FFEBEE',
                        color: confidence.score >= 0.75 ? '#2E7D32' : confidence.score >= 0.5 ? '#E65100' : '#C62828'
                      }}>
                        {confidence.percentage} Confidence
                      </span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div style={{
                    padding: '16px',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    flexWrap: 'wrap'
                  }}>
                    <button
                      onClick={() => {
                        const text = job.stages[2]?.output?.text || '';
                        const codeMatch = text.match(/```python([\s\S]*?)```/);
                        const code = codeMatch ? codeMatch[1].trim() : text;
                        navigator.clipboard.writeText(code);
                        alert('✅ PySpark code copied!\n\nPaste into Fabric Notebook.');
                      }}
                      style={{
                        padding: '10px 20px',
                        background: '#f5f5f5',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 500
                      }}
                    >
                      📋 Copy Code
                    </button>
                    
                    <button
                      onClick={() => deployToFabric(job.id)}
                      disabled={fabricStatus.deploying}
                      style={{
                        padding: '10px 20px',
                        background: fabricStatus.deploying ? '#9e9e9e' : '#4CAF50',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: fabricStatus.deploying ? 'not-allowed' : 'pointer',
                        fontWeight: 600
                      }}
                    >
                      {fabricStatus.deploying ? '⏳ Deploying...' : '🚀 Deploy to Fabric'}
                    </button>

                    {fabricStatus.notebookUrl && (
                      <a
                        href={fabricStatus.notebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '10px 20px',
                          background: '#0078D4',
                          color: 'white',
                          borderRadius: '6px',
                          textDecoration: 'none',
                          fontWeight: 500
                        }}
                      >
                        📓 Open in Fabric
                      </a>
                    )}
                  </div>

                  {/* Status Messages */}
                  {(fabricStatus.message || fabricStatus.error) && (
                    <div style={{
                      padding: '12px 16px',
                      background: fabricStatus.error ? '#FFEBEE' : '#E3F2FD',
                      borderTop: '1px solid #e0e0e0',
                      fontSize: '13px'
                    }}>
                      {fabricStatus.message && <p style={{ margin: 0, color: '#1976D2' }}>{fabricStatus.message}</p>}
                      {fabricStatus.error && <p style={{ margin: 0, color: '#C62828' }}>❌ {fabricStatus.error}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Manual Instructions */}
        <div style={{
          marginTop: '32px',
          padding: '20px',
          background: '#f0f6ff',
          borderRadius: '8px',
          border: '1px solid #bbdefb'
        }}>
          <h4 style={{ margin: '0 0 12px', color: '#1565C0' }}>📖 Manual Deployment Steps</h4>
          <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', lineHeight: '1.8' }}>
            <li>Go to <a href="https://app.fabric.microsoft.com" target="_blank" rel="noopener noreferrer">app.fabric.microsoft.com</a></li>
            <li>Open workspace: <strong>JHP-Demo</strong></li>
            <li>Click <strong>+ New → Notebook</strong></li>
            <li>Click "Copy Code" above, then paste into the notebook cell</li>
            <li>Click <strong>▶ Run All</strong> to execute</li>
          </ol>
        </div>
      </div>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header */}
      <header style={{
        background: 'linear-gradient(135deg, #1a237e 0%, #0d47a1 100%)',
        color: 'white',
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px' }}>JHP - Code Conversion - ADEPT</h1>
          <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.9 }}>
            Mastech AI Powered • Microsoft Fabric
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', opacity: 0.8 }}>Jefferson Health Plans</span>
          <img 
            src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" 
            alt="Microsoft" 
            style={{ height: '20px' }}
          />
        </div>
      </header>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid #e0e0e0',
        background: '#fafafa'
      }}>
        {[
          { id: 'workflow', label: '🤖 Agent Workflow', desc: 'Full Pipeline' },
          { id: 'deploy', label: '🚀 Deploy Notebook', desc: 'Fabric Deployment' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            style={{
              padding: '14px 24px',
              border: 'none',
              borderBottom: activeTab === tab.id ? '3px solid #2196F3' : '3px solid transparent',
              background: activeTab === tab.id ? 'white' : 'transparent',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start'
            }}
          >
            <span style={{ fontWeight: 600, color: activeTab === tab.id ? '#2196F3' : '#333' }}>
              {tab.label}
            </span>
            <span style={{ fontSize: '11px', color: '#666' }}>{tab.desc}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{ padding: '0' }}>
        {activeTab === 'workflow' && renderWorkflowTab()}
        {activeTab === 'deploy' && renderDeployTab()}
      </div>
    </div>
  );
}
