import { lazy, Suspense, useEffect, useState } from 'react';
import { V3App } from './v3/V3App';

const V1App = lazy(() => import('./v1/V1App').then((m) => ({ default: m.V1App })));
const V2App = lazy(() => import('./v2/V2App').then((m) => ({ default: m.V2App })));

type VersionKey = 'v1' | 'v2' | 'v3';

function readInitialVersion(): VersionKey {
  const params = new URLSearchParams(window.location.search);
  const vParam = params.get('v');
  const path = window.location.pathname.toLowerCase();
  if (vParam === '1' || path === '/v1' || path.startsWith('/v1/')) {
    return 'v1';
  }
  if (vParam === '2' || path === '/v2' || path.startsWith('/v2/')) {
    return 'v2';
  }
  return 'v3';
}

export function App() {
  const [version, setVersion] = useState<VersionKey>(readInitialVersion);

  useEffect(() => {
    const handlePop = () => setVersion(readInitialVersion());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const switchVersion = (target: VersionKey) => {
    const nextUrl = target === 'v1' ? '/?v=1' : target === 'v2' ? '/?v=2' : '/';
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0 });
    setVersion(target);
  };

  if (version === 'v1') {
    return (
      <Suspense fallback={null}>
        <V1App onSwitchToV2={() => switchVersion('v2')} />
        <button
          type="button"
          onClick={() => switchVersion('v3')}
          style={{
            position: 'fixed',
            right: 18,
            bottom: 18,
            zIndex: 99,
            padding: '8px 14px',
            borderRadius: 999,
            border: '1px solid rgba(255,224,174,0.55)',
            background: 'rgba(22,16,13,0.86)',
            color: '#fce6bf',
            fontSize: 12.5,
            fontWeight: 600,
            backdropFilter: 'blur(12px)',
            cursor: 'pointer',
          }}
        >
          ← 返回 V3 活态书房
        </button>
      </Suspense>
    );
  }

  if (version === 'v2') {
    return (
      <Suspense fallback={null}>
        <V2App onSwitchToV1={() => switchVersion('v1')} />
        <button
          type="button"
          onClick={() => switchVersion('v3')}
          style={{
            position: 'fixed',
            right: 18,
            bottom: 18,
            zIndex: 99,
            padding: '8px 14px',
            borderRadius: 999,
            border: '1px solid rgba(255,224,174,0.55)',
            background: 'rgba(22,16,13,0.86)',
            color: '#fce6bf',
            fontSize: 12.5,
            fontWeight: 600,
            backdropFilter: 'blur(12px)',
            cursor: 'pointer',
          }}
        >
          ← 返回 V3 活态书房
        </button>
      </Suspense>
    );
  }

  return <V3App onSwitchVersion={(target) => switchVersion(target)} />;
}

export default App;
