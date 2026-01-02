import { NextRequest, NextResponse } from 'next/server';

// Gemini 2.5 API endpoint
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

// ============================================================================
// EMBEDDED CONTEXT (Per TDD - No YAML parsing needed)
// ============================================================================

const INFORMATICA_EXAMPLES = `
## REFERENCE EXAMPLES (Follow these patterns)

### Example 1: Expression with Date Calculations
**Source:**
\`\`\`
-- Expression Transformation: EXP_MEMBER_AGE
MEMBER_AGE = TRUNC(MONTHS_BETWEEN(EFF_DATE, BIRTH_DATE) / 12)
AGE_BAND = IIF(MEMBER_AGE < 18, 'PEDIATRIC', IIF(MEMBER_AGE < 65, 'ADULT', 'SENIOR'))
\`\`\`
**Target PySpark:**
\`\`\`python
from pyspark.sql import functions as F

def transform_member_age(df):
    return df.withColumn(
        "member_age",
        F.floor(F.months_between(F.col("eff_date"), F.col("birth_date")) / 12)
    ).withColumn(
        "age_band",
        F.when(F.col("member_age") < 18, "PEDIATRIC")
         .when(F.col("member_age") < 65, "ADULT")
         .otherwise("SENIOR")
    )
\`\`\`

### Example 2: Lookup with Broadcast Join
**Source:**
\`\`\`
-- Lookup Transformation: LKP_PROVIDER
-- Condition: PROVIDER_NPI = IN_PROVIDER_NPI
-- Multiple Match: Use First
\`\`\`
**Target PySpark:**
\`\`\`python
from pyspark.sql import functions as F
from pyspark.sql.window import Window

def lookup_provider(claims_df, provider_df):
    # Deduplicate (Informatica returns FIRST match)
    provider_deduped = provider_df.withColumn(
        "_rn", F.row_number().over(Window.partitionBy("provider_npi").orderBy("effective_date"))
    ).filter(F.col("_rn") == 1).drop("_rn")
    
    return claims_df.join(F.broadcast(provider_deduped), "provider_npi", "left")
\`\`\`

### Example 3: Router for Conditional Routing
**Source:**
\`\`\`
-- Router: RTR_ELIGIBILITY
-- Groups: ACTIVE, TERMED, HISTORICAL
\`\`\`
**Target PySpark:**
\`\`\`python
def route_eligibility(df):
    active_df = df.filter(F.col("term_date").isNull() | (F.col("term_date") > F.current_date()))
    termed_df = df.filter((F.col("term_date") <= F.current_date()) & (F.col("term_date") > F.date_sub(F.current_date(), 90)))
    historical_df = df.filter(F.col("term_date") <= F.date_sub(F.current_date(), 90))
    return {"active": active_df, "termed": termed_df, "historical": historical_df}
\`\`\`
`;

const INFORMATICA_DICTIONARY = `
## FUNCTION MAPPINGS

### Null Handling
- \`ISNULL(value, replacement)\` → \`F.coalesce(col, replacement)\`
- \`NVL(value, replacement)\` → \`F.coalesce(col, replacement)\`
- \`IIF(condition, true_val, false_val)\` → \`F.when(condition, true_val).otherwise(false_val)\`

### Date/Time
- \`SYSDATE\` → \`F.current_timestamp()\`
- \`ADD_TO_DATE(date, 'DD', num)\` → \`F.date_add(col, num)\`
- \`MONTHS_BETWEEN(date1, date2)\` → \`F.months_between(col1, col2)\`
- \`TRUNC(date, 'MM')\` → \`F.trunc(col, 'MM')\`

### String Functions
- \`SUBSTR(string, start, length)\` → \`F.substring(col, start, length)\`
- \`UPPER(string)\` → \`F.upper(col)\`
- \`CONCAT(str1, str2)\` → \`F.concat(col1, col2)\`

### Aggregates
- \`SUM(value)\` → \`F.sum(col)\`
- \`COUNT(value)\` → \`F.count(col)\`
- \`AVG(value)\` → \`F.avg(col)\`

### Transformation Mappings
- **Source Qualifier** → \`spark.read.table()\`
- **Expression** → \`.withColumn()\`
- **Filter** → \`.filter()\`
- **Aggregator** → \`.groupBy().agg()\`
- **Joiner** → \`.join()\`
- **Lookup** → \`.join() + F.broadcast()\`
- **Router** → Multiple \`.filter()\` DataFrames
- **Update Strategy** → Delta Lake MERGE
`;

const INFORMATICA_GOTCHAS = `
## ⚠️ GOTCHAS TO AVOID

### NULL Comparison
- **Informatica:** NULL = NULL evaluates to TRUE
- **PySpark:** NULL == NULL evaluates to NULL (rows excluded!)
- **Solution:** \`df.filter((F.col("status") == "ACTIVE") | F.col("status").isNull())\`

### Lookup Multiple Matches
- **Informatica:** Returns FIRST matching row
- **PySpark:** Join returns ALL matching rows (row explosion!)
- **Solution:** Deduplicate with row_number() before joining

### String Concatenation with NULL
- **Informatica:** CONCAT('Hello', NULL) = 'Hello'
- **PySpark:** F.concat('Hello', None) = NULL
- **Solution:** Use F.concat_ws() or F.coalesce()

### Date Format Strings
- **Informatica:** 'YYYY-MM-DD HH24:MI:SS'
- **PySpark:** 'yyyy-MM-dd HH:mm:ss' (case-sensitive!)
`;

// ============================================================================
// Get Context for Platform
// ============================================================================
function getContextForPlatform(platform: string, stage: number): string {
  if (platform === 'informatica' && stage <= 2) {
    return `${INFORMATICA_EXAMPLES}\n${INFORMATICA_DICTIONARY}\n${INFORMATICA_GOTCHAS}`;
  }
  return '';
}

// ============================================================================
// Calculate Confidence Score (0.0 to 1.0) per TDD - ALL PLATFORMS
// ============================================================================
function calculateConfidence(
  sourceCode: string,
  platform: string,
  stage: number
): { score: number; percentage: string; factors: Record<string, number>; recommendations: string[] } {
  const factors: Record<string, number> = {};
  const recommendations: string[] = [];
  const codeUpper = sourceCode.toUpperCase();
  const codeLower = sourceCode.toLowerCase();
  
  // Base score varies by stage (later stages = more confidence)
  factors.base = stage === 1 ? 0.45 : stage === 2 ? 0.55 : stage === 3 ? 0.65 : 0.70;
  
  // ========== PLATFORM-SPECIFIC BONUSES ==========
  if (platform === 'sas') {
    // SAS pattern recognition bonuses
    if (codeLower.includes('data ') || codeLower.includes('proc ')) factors.sasPatterns = 0.10;
    if (codeLower.includes('member') || codeLower.includes('claim') || codeLower.includes('provider')) factors.healthcareContext = 0.08;
    if (codeLower.includes('libname')) factors.libraryMapping = 0.05;
    // Simple SAS (DATA step only) gets bonus
    if (!codeLower.includes('proc sql') && !codeLower.includes('macro')) factors.simpleStructure = 0.07;
  } else if (platform === 'informatica') {
    factors.examples = 0.08;
    factors.dictionary = 0.06;
    factors.gotchas = 0.06;
    if (codeLower.includes('source qualifier')) factors.sourceQualifier = 0.05;
  } else if (platform === 'ssis') {
    if (codeLower.includes('dataflow') || codeLower.includes('oledb')) factors.ssisPatterns = 0.10;
    if (codeLower.includes('execute sql')) factors.sqlTasks = 0.05;
    if (!codeLower.includes('script')) factors.noScripts = 0.05;
  } else if (platform === 'sql') {
    if (codeLower.includes('select') || codeLower.includes('create')) factors.sqlPatterns = 0.12;
    if (codeLower.includes('stored procedure') || codeLower.includes('create proc')) factors.storedProc = 0.05;
  }
  
  // ========== COMPLEXITY DETECTION (Penalties) ==========
  // SAS-specific complexity
  if (platform === 'sas') {
    if (codeUpper.includes('PROC SQL')) { factors.procSql = -0.03; recommendations.push('PROC SQL detected - verify join logic'); }
    if (codeUpper.includes('%MACRO') || codeUpper.includes('%LET')) { factors.macros = -0.05; recommendations.push('Macros detected - verify parameter conversion'); }
    if (codeUpper.includes('MERGE')) { factors.merge = -0.03; recommendations.push('MERGE detected - verify join keys'); }
    if (codeUpper.includes('ARRAY')) { factors.array = -0.05; recommendations.push('Array processing - may need UDF'); }
    if (codeUpper.includes('DO WHILE') || codeUpper.includes('DO UNTIL')) { factors.loops = -0.04; recommendations.push('Loop logic - verify conversion'); }
  }
  
  // Informatica-specific complexity
  if (platform === 'informatica') {
    if (codeUpper.includes('LOOKUP') || codeUpper.includes('LKP_')) { factors.lookup = -0.03; recommendations.push('Lookup - verify deduplication'); }
    if (codeUpper.includes('ROUTER') || codeUpper.includes('RTR_')) { factors.router = -0.03; recommendations.push('Router - verify branch conditions'); }
    if (codeUpper.includes('UPDATE STRATEGY') || codeUpper.includes('DD_INSERT')) { factors.updateStrategy = -0.05; recommendations.push('Update Strategy - verify MERGE logic'); }
    if (codeUpper.includes('SCD') || codeUpper.includes('TYPE 2')) { factors.scd = -0.05; recommendations.push('SCD pattern - verify history tracking'); }
  }
  
  // SSIS-specific complexity
  if (platform === 'ssis') {
    if (codeUpper.includes('SCRIPT TASK') || codeUpper.includes('SCRIPT COMPONENT')) { factors.script = -0.08; recommendations.push('Script component - requires manual review'); }
    if (codeUpper.includes('FOREACH LOOP')) { factors.loop = -0.04; recommendations.push('ForEach loop - verify iteration logic'); }
  }
  
  // Universal complexity penalties
  if (codeUpper.includes('SQL OVERRIDE') || codeUpper.includes('/* SQL')) { factors.customSQL = -0.08; recommendations.push('Custom SQL - requires manual validation'); }
  
  // ========== CODE QUALITY BONUSES ==========
  const lineCount = sourceCode.split('\n').length;
  if (lineCount < 50) factors.shortCode = 0.05;
  else if (lineCount > 500) { factors.longCode = -0.05; recommendations.push('Large codebase - consider splitting'); }
  
  // ========== CALCULATE FINAL SCORE ==========
  const rawScore = Object.values(factors).reduce((a, b) => a + b, 0);
  const score = Math.min(0.95, Math.max(0.25, rawScore)); // Cap between 25% and 95%
  
  // Add summary recommendation based on score
  if (score >= 0.80) {
    recommendations.unshift('✅ High confidence - automated deployment recommended');
  } else if (score >= 0.65) {
    recommendations.unshift('🟢 Good confidence - light review recommended');
  } else if (score >= 0.50) {
    recommendations.unshift('⚠️ Medium confidence - review before deployment');
  } else {
    recommendations.unshift('❌ Low confidence - manual review required');
  }
  
  return { 
    score: Math.round(score * 100) / 100, 
    percentage: `${Math.round(score * 100)}%`,
    factors, 
    recommendations 
  };
}

export async function POST(request: NextRequest) {
  try {
    const { prompt, context, stage, platform, sourceCode } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API key not configured' }, { status: 500 });
    }

    // Get embedded context for platform
    const contextPrompt = getContextForPlatform(platform || '', stage || 1);
    const contextUsed = {
      examples: platform === 'informatica',
      dictionary: platform === 'informatica',
      gotchas: platform === 'informatica'
    };

    // Build full prompt
    let fullPrompt = prompt;
    if (contextPrompt && stage <= 2) {
      fullPrompt = `${prompt}\n${contextPrompt}`;
    }
    if (context) {
      fullPrompt = `${fullPrompt}\n\n--- Previous Stage Output ---\n${context}`;
    }

    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.3,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', errorText);
      return NextResponse.json({ error: `Gemini API error: ${response.status}`, details: errorText }, { status: response.status });
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Calculate confidence
    const confidence = calculateConfidence(sourceCode || prompt, platform || '', stage || 1);

    return NextResponse.json({
      success: true,
      output: generatedText,
      stage,
      platform,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        outputTokens: data.usageMetadata?.candidatesTokenCount || 0,
      },
      confidence,
      contextUsed
    });

  } catch (error) {
    console.error('Gemini API error:', error);
    return NextResponse.json({ error: 'Failed to call Gemini API', details: String(error) }, { status: 500 });
  }
}

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;
  return NextResponse.json({
    configured: !!apiKey,
    model: 'gemini-2.0-flash-exp',
    features: ['embedded-context', 'confidence-scoring', 'tdd-compliant']
  });
}
