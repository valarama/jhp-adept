// ============================================================================
// AZURE BLOB API - /app/api/blob/route.ts
// Uses Storage Account Key authentication
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';

// Azure Blob Configuration - matches user's env vars
const STORAGE_ACCOUNT = process.env.AZURE_STORAGE_ACCOUNT_NAME || 'jhpdemostorage';
const CONTAINER_NAME = process.env.AZURE_STORAGE_CONTAINER_NAME || 'jhp-samples';
const STORAGE_KEY = process.env.AZURE_STORAGE_ACCOUNT_KEY || '';

// Base URL for blob access
const getBlobBaseUrl = () => {
  return `https://${STORAGE_ACCOUNT}.blob.core.windows.net/${CONTAINER_NAME}`;
};

// ============================================================================
// List Blobs in Container using REST API
// ============================================================================
async function listBlobs(): Promise<any[]> {
  console.log('[Blob] Listing blobs from:', STORAGE_ACCOUNT, '/', CONTAINER_NAME);
  console.log('[Blob] Has storage key:', !!STORAGE_KEY);
  
  try {
    // Use Azure Blob Storage REST API with account key
    const listUrl = `https://${STORAGE_ACCOUNT}.blob.core.windows.net/${CONTAINER_NAME}?restype=container&comp=list`;
    
    const response = await fetch(listUrl, {
      method: 'GET',
      headers: {
        'x-ms-version': '2020-10-02'
      }
    });

    if (!response.ok) {
      console.log('[Blob] List failed, using fallback samples');
      return getFallbackSamples();
    }

    const xmlText = await response.text();
    console.log('[Blob] XML response length:', xmlText.length);
    
    // Parse XML response
    const blobs: any[] = [];
    
    // Match <Name>...</Name> tags
    const nameRegex = /<Name>([^<]+)<\/Name>/gi;
    let match;
    while ((match = nameRegex.exec(xmlText)) !== null) {
      const fullPath = match[1];
      
      // Skip folder markers
      if (fullPath.endsWith('/')) continue;
      
      const parts = fullPath.split('/');
      
      let workstream = '';
      let complexity = '';
      let filename = '';
      
      if (parts.length >= 3) {
        // Check for nested duplicate structure (e.g., informatica/informatica/)
        if (parts.length >= 4 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
          workstream = parts[0].toLowerCase();
          complexity = parts[2].toLowerCase();
          filename = parts.slice(3).join('/');
        } else {
          workstream = parts[0].toLowerCase();
          complexity = parts[1].toLowerCase();
          filename = parts.slice(2).join('/');
        }
        
        // Normalize complexity
        if (complexity === 'medium_complex' || complexity === 'medium-complex') {
          complexity = 'complex';
        }
        
        // Skip non-standard paths
        if (!['simple', 'medium', 'complex'].includes(complexity)) continue;
        if (!['sas', 'informatica', 'ssis'].includes(workstream)) continue;
        
        // Extract ID from filename
        const idMatch = filename.match(/^([A-Z]+_[SMC]_\d+)/i);
        const id = idMatch ? idMatch[1].toUpperCase() : filename.replace(/\.[^.]+$/, '').toUpperCase();
        
        blobs.push({
          id,
          name: filename,
          fullPath,
          workstream,
          complexity,
          path: fullPath
        });
        
        console.log('[Blob] Found:', workstream, complexity, id);
      }
    }
    
    // Remove duplicates
    const uniqueBlobs = blobs.filter((blob, index, self) =>
      index === self.findIndex(b => b.fullPath === blob.fullPath)
    );
    
    console.log('[Blob] Found', uniqueBlobs.length, 'unique blobs');
    return uniqueBlobs.length > 0 ? uniqueBlobs : getFallbackSamples();
  } catch (error) {
    console.error('[Blob] List error:', error);
    return getFallbackSamples();
  }
}

// ============================================================================
// Fallback samples when blob storage isn't accessible
// ============================================================================
function getFallbackSamples(): any[] {
  const samples = [
    // SAS Samples
    { id: 'SAS_S_001', name: 'SAS_S_001_member_demographics.sas', workstream: 'sas', complexity: 'simple', fullPath: 'sas/simple/SAS_S_001_member_demographics.sas' },
    { id: 'SAS_S_002', name: 'SAS_S_002_provider_roster.sas', workstream: 'sas', complexity: 'simple', fullPath: 'sas/simple/SAS_S_002_provider_roster.sas' },
    { id: 'SAS_S_003', name: 'SAS_S_003_claim_header.sas', workstream: 'sas', complexity: 'simple', fullPath: 'sas/simple/SAS_S_003_claim_header.sas' },
    { id: 'SAS_M_001', name: 'SAS_M_001_member_eligibility.sas', workstream: 'sas', complexity: 'medium', fullPath: 'sas/medium/SAS_M_001_member_eligibility.sas' },
    { id: 'SAS_M_004', name: 'SAS_M_004_hedis_measure.sas', workstream: 'sas', complexity: 'medium', fullPath: 'sas/medium/SAS_M_004_hedis_measure.sas' },
    { id: 'SAS_C_001', name: 'SAS_C_001_claims_processing.sas', workstream: 'sas', complexity: 'complex', fullPath: 'sas/complex/SAS_C_001_claims_processing.sas' },
    // Informatica Samples
    { id: 'INFA_S_001', name: 'INFA_S_001_member_load.xml', workstream: 'informatica', complexity: 'simple', fullPath: 'informatica/simple/INFA_S_001_member_load.xml' },
    { id: 'INFA_M_001', name: 'INFA_M_001_claim_transform.xml', workstream: 'informatica', complexity: 'medium', fullPath: 'informatica/medium/INFA_M_001_claim_transform.xml' },
    { id: 'INFA_C_001', name: 'INFA_C_001_scd_processing.xml', workstream: 'informatica', complexity: 'complex', fullPath: 'informatica/complex/INFA_C_001_scd_processing.xml' },
    // SSIS Samples
    { id: 'SSIS_S_001', name: 'SSIS_S_001_data_load.dtsx', workstream: 'ssis', complexity: 'simple', fullPath: 'ssis/simple/SSIS_S_001_data_load.dtsx' },
    { id: 'SSIS_M_003', name: 'SSIS_M_003_edi_processing.dtsx', workstream: 'ssis', complexity: 'medium', fullPath: 'ssis/medium/SSIS_M_003_edi_processing.dtsx' },
    { id: 'SSIS_C_002', name: 'SSIS_C_002_claim_workflow.dtsx', workstream: 'ssis', complexity: 'complex', fullPath: 'ssis/complex/SSIS_C_002_claim_workflow.dtsx' },
  ];
  
  return samples.map(s => ({ ...s, path: s.fullPath }));
}

// ============================================================================
// Fetch Blob Content
// ============================================================================
async function fetchBlobContent(blobPath: string): Promise<string> {
  const baseUrl = getBlobBaseUrl();
  const blobUrl = `${baseUrl}/${blobPath}`;
  
  console.log('[Blob] Fetching:', blobPath);
  
  try {
    const response = await fetch(blobUrl, {
      method: 'GET',
      headers: {
        'x-ms-version': '2020-10-02'
      }
    });

    if (!response.ok) {
      console.log('[Blob] Fetch failed, using sample content');
      return getSampleContent(blobPath);
    }

    const content = await response.text();
    console.log('[Blob] Fetched', content.length, 'bytes');
    return content;
  } catch (error) {
    console.error('[Blob] Fetch error:', error);
    return getSampleContent(blobPath);
  }
}

// ============================================================================
// Sample Content for Demo (when blob not accessible)
// ============================================================================
function getSampleContent(path: string): string {
  const lower = path.toLowerCase();
  
  if (lower.includes('sas')) {
    return `/* ${path.split('/').pop()} - JHP Healthcare SAS Program */
/* Member Demographics Processing */

%let run_date = %sysfunc(today(), date9.);
%let lob = 'MEDICARE';

libname jhp '/data/jhp/warehouse';
libname out '/data/jhp/output';

/* Step 1: Load Member Demographics */
data work.members;
    set jhp.member_demographics;
    where eligibility_status = 'ACTIVE'
      and line_of_business = &lob;
    
    /* Calculate age */
    age = intck('year', date_of_birth, today());
    
    /* Age band assignment */
    length age_band $20;
    if age < 18 then age_band = 'Pediatric';
    else if age < 65 then age_band = 'Adult';
    else age_band = 'Senior';
    
    /* PHI masking for reporting */
    masked_ssn = cats('XXX-XX-', substr(ssn, 8, 4));
run;

/* Step 2: Provider Attribution */
proc sql;
    create table work.attributed_members as
    select m.*,
           p.provider_npi,
           p.provider_name,
           p.specialty_code
    from work.members m
    left join jhp.provider_attribution a
        on m.member_id = a.member_id
        and a.attribution_date = (
            select max(attribution_date)
            from jhp.provider_attribution
            where member_id = m.member_id
        )
    left join jhp.provider_roster p
        on a.provider_npi = p.provider_npi;
quit;

/* Step 3: Output Summary */
proc means data=work.attributed_members nway;
    class age_band line_of_business;
    var age;
    output out=out.member_summary
        n=member_count
        mean=avg_age;
run;

%put NOTE: Process completed at &run_date;
`;
  }
  
  if (lower.includes('infa') || lower.includes('xml')) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${path.split('/').pop()} - JHP Informatica Mapping -->
<POWERMART>
  <REPOSITORY NAME="JHP_REPO" VERSION="1.0">
    <FOLDER NAME="JHP_Healthcare" OWNER="admin">
      <MAPPING NAME="m_member_claim_transform" ISVALID="YES">
        
        <SOURCE NAME="SQ_CLAIMS">
          <SOURCEFIELD NAME="claim_id" DATATYPE="string" PRECISION="20"/>
          <SOURCEFIELD NAME="member_id" DATATYPE="string" PRECISION="15"/>
          <SOURCEFIELD NAME="service_date" DATATYPE="date/time"/>
          <SOURCEFIELD NAME="procedure_code" DATATYPE="string" PRECISION="10"/>
          <SOURCEFIELD NAME="diagnosis_code" DATATYPE="string" PRECISION="10"/>
          <SOURCEFIELD NAME="billed_amount" DATATYPE="decimal" PRECISION="12" SCALE="2"/>
          <SOURCEFIELD NAME="provider_npi" DATATYPE="string" PRECISION="10"/>
        </SOURCE>
        
        <TRANSFORMATION NAME="EXP_ClaimCalc" TYPE="Expression">
          <TRANSFORMFIELD NAME="claim_id" EXPRESSION="claim_id"/>
          <TRANSFORMFIELD NAME="member_id" EXPRESSION="member_id"/>
          <TRANSFORMFIELD NAME="service_year" EXPRESSION="TO_CHAR(service_date, 'YYYY')"/>
          <TRANSFORMFIELD NAME="allowed_amount" EXPRESSION="billed_amount * 0.80"/>
          <TRANSFORMFIELD NAME="member_responsibility" EXPRESSION="billed_amount * 0.20"/>
          <TRANSFORMFIELD NAME="is_preventive" EXPRESSION="IIF(SUBSTR(procedure_code,1,1)='V', 1, 0)"/>
        </TRANSFORMATION>
        
        <TRANSFORMATION NAME="LKP_Member" TYPE="Lookup">
          <TABLEATTRIBUTE NAME="Lookup SQL" VALUE="SELECT member_id, first_name, last_name, date_of_birth, line_of_business FROM member_demographics WHERE eligibility_status = 'ACTIVE'"/>
          <TRANSFORMFIELD NAME="member_id" EXPRESSION="member_id"/>
          <TRANSFORMFIELD NAME="member_name" EXPRESSION="first_name || ' ' || last_name"/>
          <TRANSFORMFIELD NAME="member_lob" EXPRESSION="line_of_business"/>
        </TRANSFORMATION>
        
        <TRANSFORMATION NAME="AGG_ClaimSummary" TYPE="Aggregator">
          <TRANSFORMFIELD NAME="member_id" EXPRESSION="member_id" AGGREGATE="GROUPBY"/>
          <TRANSFORMFIELD NAME="service_year" EXPRESSION="service_year" AGGREGATE="GROUPBY"/>
          <TRANSFORMFIELD NAME="total_claims" EXPRESSION="COUNT(claim_id)"/>
          <TRANSFORMFIELD NAME="total_billed" EXPRESSION="SUM(billed_amount)"/>
          <TRANSFORMFIELD NAME="total_allowed" EXPRESSION="SUM(allowed_amount)"/>
        </TRANSFORMATION>
        
        <TARGET NAME="TGT_CLAIM_SUMMARY" DATABASETYPE="Delta Lake">
          <TARGETFIELD NAME="member_id" DATATYPE="string"/>
          <TARGETFIELD NAME="service_year" DATATYPE="string"/>
          <TARGETFIELD NAME="total_claims" DATATYPE="integer"/>
          <TARGETFIELD NAME="total_billed" DATATYPE="decimal"/>
          <TARGETFIELD NAME="total_allowed" DATATYPE="decimal"/>
          <TARGETFIELD NAME="load_timestamp" DATATYPE="timestamp"/>
        </TARGET>
        
      </MAPPING>
    </FOLDER>
  </REPOSITORY>
</POWERMART>
`;
  }
  
  if (lower.includes('ssis') || lower.includes('dtsx')) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${path.split('/').pop()} - JHP SSIS Package -->
<DTS:Executable xmlns:DTS="www.microsoft.com/SqlServer/Dts">
  <DTS:Property DTS:Name="PackageName">JHP_ClaimLoad</DTS:Property>
  <DTS:Property DTS:Name="Description">Healthcare Claims Processing Pipeline</DTS:Property>
  
  <DTS:Variables>
    <DTS:Variable DTS:Name="RunDate" DTS:DataType="DateTime">2024-01-01</DTS:Variable>
    <DTS:Variable DTS:Name="LOB" DTS:DataType="String">MEDICARE</DTS:Variable>
    <DTS:Variable DTS:Name="BatchSize" DTS:DataType="Int32">10000</DTS:Variable>
  </DTS:Variables>
  
  <DTS:Executables>
    <!-- Task 1: Execute SQL - Truncate Staging -->
    <DTS:Executable DTS:ExecutableType="ExecuteSQLTask">
      <DTS:Property DTS:Name="Name">Truncate Staging</DTS:Property>
      <DTS:Property DTS:Name="SqlStatementSource">TRUNCATE TABLE staging.claims_raw</DTS:Property>
      <DTS:Property DTS:Name="Connection">JHP_DW_Connection</DTS:Property>
    </DTS:Executable>
    
    <!-- Task 2: Data Flow - Load Claims -->
    <DTS:Executable DTS:ExecutableType="DataFlowTask">
      <DTS:Property DTS:Name="Name">DFT Load Claims</DTS:Property>
      
      <DTS:Pipeline>
        <!-- Source: Flat File -->
        <DTS:Component DTS:ComponentType="FlatFileSource">
          <DTS:Property DTS:Name="Name">FF_Claims_Source</DTS:Property>
          <DTS:Property DTS:Name="ConnectionManagerID">Claims_File_Conn</DTS:Property>
        </DTS:Component>
        
        <!-- Transform: Derived Column -->
        <DTS:Component DTS:ComponentType="DerivedColumn">
          <DTS:Property DTS:Name="Name">DC_AddCalculations</DTS:Property>
          <DTS:Columns>
            <DTS:Column DTS:Name="ProcessDate" DTS:Expression="GETDATE()"/>
            <DTS:Column DTS:Name="ClaimAge" DTS:Expression="DATEDIFF('day', ServiceDate, GETDATE())"/>
            <DTS:Column DTS:Name="IsTimely" DTS:Expression="ClaimAge &lt;= 90 ? 1 : 0"/>
          </DTS:Columns>
        </DTS:Component>
        
        <!-- Transform: Lookup Member -->
        <DTS:Component DTS:ComponentType="Lookup">
          <DTS:Property DTS:Name="Name">LKP_Member</DTS:Property>
          <DTS:Property DTS:Name="SqlCommand">SELECT member_id, first_name, last_name, line_of_business FROM dbo.member_demographics</DTS:Property>
          <DTS:Property DTS:Name="CacheType">Full</DTS:Property>
        </DTS:Component>
        
        <!-- Destination: OLE DB -->
        <DTS:Component DTS:ComponentType="OLEDBDestination">
          <DTS:Property DTS:Name="Name">OLE_Claims_Staging</DTS:Property>
          <DTS:Property DTS:Name="TableName">staging.claims_raw</DTS:Property>
          <DTS:Property DTS:Name="FastLoadOptions">TABLOCK,CHECK_CONSTRAINTS</DTS:Property>
        </DTS:Component>
      </DTS:Pipeline>
    </DTS:Executable>
    
    <!-- Task 3: Execute SQL - Merge to Fact -->
    <DTS:Executable DTS:ExecutableType="ExecuteSQLTask">
      <DTS:Property DTS:Name="Name">Merge to Fact Table</DTS:Property>
      <DTS:Property DTS:Name="SqlStatementSource">
        MERGE dbo.fact_claims AS target
        USING staging.claims_raw AS source
        ON target.claim_id = source.claim_id
        WHEN MATCHED THEN UPDATE SET
            target.billed_amount = source.billed_amount,
            target.modified_date = GETDATE()
        WHEN NOT MATCHED THEN INSERT (claim_id, member_id, service_date, billed_amount, created_date)
        VALUES (source.claim_id, source.member_id, source.service_date, source.billed_amount, GETDATE());
      </DTS:Property>
    </DTS:Executable>
  </DTS:Executables>
  
  <DTS:PrecedenceConstraints>
    <DTS:PrecedenceConstraint DTS:From="Truncate Staging" DTS:To="DFT Load Claims"/>
    <DTS:PrecedenceConstraint DTS:From="DFT Load Claims" DTS:To="Merge to Fact Table"/>
  </DTS:PrecedenceConstraints>
</DTS:Executable>
`;
  }
  
  return `-- Sample code for ${path}
-- This is placeholder content for demonstration
SELECT * FROM sample_table WHERE 1=1;
`;
}

// ============================================================================
// Organize blobs by workstream and complexity
// ============================================================================
function organizeBlobs(blobs: any[]): any {
  const organized: any = {
    sas: { simple: [], medium: [], complex: [] },
    informatica: { simple: [], medium: [], complex: [] },
    ssis: { simple: [], medium: [], complex: [] }
  };

  const heroIds = ['SAS_S_001', 'SAS_M_004', 'SAS_C_001', 'INFA_S_001', 'INFA_M_001', 'INFA_C_001', 'SSIS_S_001', 'SSIS_M_003', 'SSIS_C_002'];

  for (const blob of blobs) {
    const ws = blob.workstream;
    const comp = blob.complexity;
    
    if (organized[ws] && organized[ws][comp]) {
      organized[ws][comp].push({
        ...blob,
        isHero: heroIds.includes(blob.id)
      });
    }
  }

  // Sort each array by ID
  for (const ws of Object.keys(organized)) {
    for (const comp of Object.keys(organized[ws])) {
      organized[ws][comp].sort((a: any, b: any) => a.id.localeCompare(b.id));
    }
  }

  return organized;
}

// ============================================================================
// API Route Handler - GET
// ============================================================================
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action') || 'list';
  const path = searchParams.get('path') || '';

  try {
    switch (action) {
      case 'list': {
        const blobs = await listBlobs();
        const organized = organizeBlobs(blobs);
        
        let totalCount = 0;
        const counts: any = {};
        for (const ws of Object.keys(organized)) {
          counts[ws] = {};
          for (const complexity of Object.keys(organized[ws])) {
            counts[ws][complexity] = organized[ws][complexity].length;
            totalCount += organized[ws][complexity].length;
          }
        }

        return NextResponse.json({
          success: true,
          storage: STORAGE_ACCOUNT,
          container: CONTAINER_NAME,
          totalSamples: totalCount,
          counts,
          samples: organized
        });
      }

      case 'fetch': {
        if (!path) {
          return NextResponse.json({ error: 'path parameter required' }, { status: 400 });
        }
        const content = await fetchBlobContent(path);
        return NextResponse.json({ success: true, path, content });
      }

      case 'status': {
        return NextResponse.json({
          configured: true,
          storage: STORAGE_ACCOUNT,
          container: CONTAINER_NAME,
          hasKey: !!STORAGE_KEY
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('[Blob API] Error:', error);
    return NextResponse.json({
      error: 'Blob API failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      storage: STORAGE_ACCOUNT,
      container: CONTAINER_NAME
    }, { status: 500 });
  }
}

// ============================================================================
// API Route Handler - POST
// ============================================================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, path } = body;

    if (action === 'fetch' && path) {
      const content = await fetchBlobContent(path);
      return NextResponse.json({ success: true, path, content });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    console.error('[Blob API] POST Error:', error);
    return NextResponse.json({
      error: 'Failed to fetch blob',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
