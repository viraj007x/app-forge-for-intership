'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { AppConfig } from '@/compiler/schemas/app-config.schema';
import styles from './BrowserFrame.module.css';

const AppRenderer = dynamic(() => import('@/runtime/renderer'), {
  ssr: false,
  loading: () => (
    <div className={styles.loading}>
      <div className={styles.loadingSpinner} />
      <span>Loading app runtime…</span>
    </div>
  ),
});

interface BrowserFrameProps {
  config: AppConfig;
  appName?: string;
  isCompiling?: boolean;
}

export default function BrowserFrame({ config, appName, isCompiling }: BrowserFrameProps) {
  const slug = (appName || config.metadata?.appName || 'my-app')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return (
    <div className={styles.frame}>
      <div className={styles.chrome}>
        <div className={styles.dots}>
          <span className={styles.dotRed} />
          <span className={styles.dotYellow} />
          <span className={styles.dotGreen} />
        </div>
        <div className={styles.urlBar}>
          <span className={styles.lock}>🔒</span>
          <span className={styles.url}>{slug}.appforge.app/dashboard</span>
        </div>
        <div className={styles.chromeActions}>
          {isCompiling && (
            <span className={styles.compilingBadge}>
              <span className={styles.compilingDot} />
              Compiling
            </span>
          )}
          <span className={styles.liveBadge}>Live</span>
        </div>
      </div>
      <div className={styles.viewport}>
        <AppRenderer config={config} />
      </div>
    </div>
  );
}
