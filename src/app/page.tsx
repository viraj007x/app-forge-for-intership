'use client';

import React, { useState, useCallback, useEffect } from 'react';
import BrowserFrame from '@/components/BrowserFrame';
import { getPreviewConfig } from '@/compiler/mock';
import type { AppConfig } from '@/compiler/schemas/app-config.schema';
import styles from './page.module.css';

interface StageInfo {
  name: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'skipped';
  duration?: number;
  details?: string;
  error?: string;
}

interface CompilationResult {
  success: boolean;
  config: AppConfig | null;
  metrics: {
    totalDuration: number;
    tokenUsage: { promptTokens: number; completionTokens: number; totalTokens: number };
    totalCost: number;
    validationScore: number;
    repairAttempts: number;
  };
  stages: StageInfo[];
  validationReport: { errors: unknown[]; warnings: unknown[]; score: number } | null;
  repairLog: string[];
  error?: string;
}

const EXAMPLE_PROMPTS = [
  { label: 'CRM System', icon: '🏢', text: 'Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.' },
  { label: 'Project Manager', icon: '📋', text: 'Create a project management tool with Kanban boards, team assignments, deadline tracking, and milestone views.' },
  { label: 'E-Commerce', icon: '🛒', text: 'Build an e-commerce store with product catalog, shopping cart, checkout, order tracking, and customer reviews.' },
  { label: 'Restaurant', icon: '🍽️', text: 'Create a restaurant reservation system with table management, menu display, and customer reviews.' },
];

const STAGE_ICONS = ['🔍', '🏗️', '⚙️', '✅', '🔧', '🚀'];

type SchemaTab = 'ui' | 'api' | 'db' | 'auth' | 'full';

function highlightJSON(json: string): string {
  return json
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"([^"]+)"(?=\s*:)/g, '<span class="json-key">"$1"</span>')
    .replace(/:\s*"([^"]*?)"/g, ': <span class="json-string">"$1"</span>')
    .replace(/:\s*(\d+\.?\d*)/g, ': <span class="json-number">$1</span>')
    .replace(/:\s*(true|false)/g, ': <span class="json-boolean">$1</span>')
    .replace(/:\s*(null)/g, ': <span class="json-null">$1</span>')
    .replace(/([{}[\]])/g, '<span class="json-brace">$1</span>');
}

function StageIcon({ status }: { status: StageInfo['status'] }) {
  switch (status) {
    case 'success': return <span className={styles.iconSuccess}>✓</span>;
    case 'error': return <span className={styles.iconError}>✗</span>;
    case 'running': return <span className={styles.iconRunning}>⟳</span>;
    case 'skipped': return <span className={styles.iconSkipped}>—</span>;
    default: return <span className={styles.iconPending}>○</span>;
  }
}

export default function HomePage() {
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0].text);
  const [isCompiling, setIsCompiling] = useState(false);
  const [result, setResult] = useState<CompilationResult | null>(null);
  const [previewConfig, setPreviewConfig] = useState<AppConfig>(() => getPreviewConfig(EXAMPLE_PROMPTS[0].text));
  const [error, setError] = useState<string | null>(null);
  const [stages, setStages] = useState<StageInfo[]>([]);
  const [demoMode, setDemoMode] = useState(true);
  const [showSchemas, setShowSchemas] = useState(false);
  const [schemaTab, setSchemaTab] = useState<SchemaTab>('ui');
  const [pipelineOpen, setPipelineOpen] = useState(true);

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setDemoMode(Boolean(data.demoMode)))
      .catch(() => {});
  }, []);

  const simulateStages = useCallback(() => {
    const names = ['Intent Extraction', 'System Design', 'Schema Generation', 'Validation', 'Repair', 'Complete'];
    setStages(names.map(name => ({ name, status: 'pending' as const })));
    let idx = 0;
    const interval = setInterval(() => {
      if (idx >= names.length - 1) { clearInterval(interval); return; }
      setStages(prev => prev.map((s, i) => {
        if (i < idx) return { ...s, status: 'success' };
        if (i === idx) return { ...s, status: 'running' };
        return s;
      }));
      idx++;
    }, 800);
    return () => clearInterval(interval);
  }, []);

  const handleCompile = async () => {
    if (!prompt.trim()) { setError('Describe the app you want to build'); return; }
    setError(null);
    setIsCompiling(true);
    setShowSchemas(false);
    const cleanup = simulateStages();

    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data: CompilationResult = await response.json();
      if (!response.ok) throw new Error((data as unknown as { error: string }).error || 'Compilation failed');

      setResult(data);
      setStages(data.stages || []);
      if (data.config) setPreviewConfig(data.config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compilation failed');
    } finally {
      setIsCompiling(false);
      cleanup?.();
    }
  };

  const activeConfig = result?.config ?? previewConfig;
  const appName = activeConfig.metadata?.appName || 'My App';

  const schemaContent = (() => {
    switch (schemaTab) {
      case 'ui': return JSON.stringify(activeConfig.ui, null, 2);
      case 'api': return JSON.stringify(activeConfig.api, null, 2);
      case 'db': return JSON.stringify(activeConfig.db, null, 2);
      case 'auth': return JSON.stringify(activeConfig.auth, null, 2);
      case 'full': return JSON.stringify(activeConfig, null, 2);
    }
  })();

  const displayStages = stages.length > 0 ? stages : [
    { name: 'Intent Extraction', status: 'pending' as const },
    { name: 'System Design', status: 'pending' as const },
    { name: 'Schema Generation', status: 'pending' as const },
    { name: 'Validation', status: 'pending' as const },
    { name: 'Repair', status: 'pending' as const },
    { name: 'Complete', status: 'pending' as const },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>⚡</span>
          <span className={styles.brandName}>AppForge</span>
        </div>
        <nav className={styles.nav}>
          <span className={styles.navItem}>6-Stage Pipeline</span>
          <span className={styles.navItem}>Validation Engine</span>
          <span className={styles.navItem}>Live Runtime</span>
        </nav>
        <div className={styles.headerBadge}>
          {demoMode ? '🟢 Demo Mode' : '🔑 API Connected'}
        </div>
      </header>

      <main className={styles.main}>
        {/* ── Left: Builder ── */}
        <aside className={styles.builder}>
          <div className={styles.hero}>
            <h1>Turn your ideas into apps</h1>
            <p>Describe your app in plain English. AppForge compiles it through a multi-stage pipeline into a working application.</p>
          </div>

          <div className={styles.promptBox}>
            <label className={styles.promptLabel}>What do you want to build?</label>
            <textarea
              className={styles.promptInput}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Build a CRM with login, contacts, dashboard..."
              disabled={isCompiling}
              rows={5}
            />
            <div className={styles.examples}>
              {EXAMPLE_PROMPTS.map(ex => (
                <button
                  key={ex.label}
                  type="button"
                  className={`${styles.exampleChip} ${prompt === ex.text ? styles.exampleChipActive : ''}`}
                  onClick={() => setPrompt(ex.text)}
                  disabled={isCompiling}
                >
                  <span>{ex.icon}</span> {ex.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.compileBtn}
              onClick={handleCompile}
              disabled={isCompiling || !prompt.trim()}
            >
              {isCompiling ? (
                <><span className={styles.spinner} /> Compiling…</>
              ) : (
                <>Build App →</>
              )}
            </button>
            {error && <div className={styles.error}>{error}</div>}
          </div>

          {/* Pipeline */}
          <div className={styles.pipelineCard}>
            <button
              type="button"
              className={styles.pipelineToggle}
              onClick={() => setPipelineOpen(v => !v)}
            >
              <span>Compiler Pipeline</span>
              <span className={styles.pipelineChevron}>{pipelineOpen ? '▾' : '▸'}</span>
            </button>
            {pipelineOpen && (
              <div className={styles.pipelineList}>
                {displayStages.map((stage, i) => (
                  <div key={stage.name} className={`${styles.stageRow} ${styles[`stage_${stage.status}`]}`}>
                    <span className={styles.stageEmoji}>{STAGE_ICONS[i]}</span>
                    <StageIcon status={stage.status} />
                    <span className={styles.stageLabel}>{stage.name}</span>
                    {stage.duration != null && (
                      <span className={styles.stageTime}>{(stage.duration / 1000).toFixed(1)}s</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Metrics */}
          {result && (
            <div className={styles.metricsRow}>
              <div className={styles.metric}>
                <strong>{(result.metrics.totalDuration / 1000).toFixed(1)}s</strong>
                <span>Latency</span>
              </div>
              <div className={styles.metric}>
                <strong>{result.metrics.validationScore}%</strong>
                <span>Validation</span>
              </div>
              <div className={styles.metric}>
                <strong>{result.metrics.repairAttempts}</strong>
                <span>Repairs</span>
              </div>
              <div className={styles.metric}>
                <strong>{result.metrics.tokenUsage.totalTokens.toLocaleString()}</strong>
                <span>Tokens</span>
              </div>
            </div>
          )}
        </aside>

        {/* ── Right: Live Preview ── */}
        <section className={styles.previewArea}>
          <div className={styles.previewToolbar}>
            <div className={styles.previewTitle}>
              <span className={styles.previewDot} />
              Live Application Preview
            </div>
            <div className={styles.previewActions}>
              <button
                type="button"
                className={`${styles.toolbarBtn} ${!showSchemas ? styles.toolbarBtnActive : ''}`}
                onClick={() => setShowSchemas(false)}
              >
                Preview
              </button>
              <button
                type="button"
                className={`${styles.toolbarBtn} ${showSchemas ? styles.toolbarBtnActive : ''}`}
                onClick={() => setShowSchemas(true)}
              >
                Schemas
              </button>
            </div>
          </div>

          <div className={`${styles.previewBody} ${showSchemas ? styles.previewBodySplit : ''}`}>
            <div className={styles.frameWrap}>
              <BrowserFrame
                config={previewConfig}
                appName={appName}
                isCompiling={isCompiling}
              />
            </div>

            {showSchemas && (
              <div className={styles.schemaPanel}>
                <div className={styles.schemaTabs}>
                  {(['ui', 'api', 'db', 'auth', 'full'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      className={`${styles.schemaTab} ${schemaTab === tab ? styles.schemaTabActive : ''}`}
                      onClick={() => setSchemaTab(tab)}
                    >
                      {tab.toUpperCase()}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() => navigator.clipboard.writeText(schemaContent)}
                  >
                    Copy
                  </button>
                </div>
                <pre className={styles.schemaCode}>
                  <code dangerouslySetInnerHTML={{ __html: highlightJSON(schemaContent) }} />
                </pre>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
