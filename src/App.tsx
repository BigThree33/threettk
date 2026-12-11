import { useEffect, useState } from 'react';
import { V1App } from './v1/V1App';
import { V2App } from './v2/V2App';

type VersionKey = 'v1' | 'v2';

function readInitialVersion(): VersionKey {
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.toLowerCase();
  if (params.get('v') === '1' || path === '/v1' || path.startsWith('/v1/')) {
    return 'v1';
  }
  return 'v2';
}

export function App() {
  const [version, setVersion] = useState<VersionKey>(readInitialVersion);

  useEffect(() => {
    const handlePop = () => setVersion(readInitialVersion());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const switchVersion = (target: VersionKey) => {
    const nextUrl = target === 'v1' ? '/?v=1' : '/';
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0 });
    setVersion(target);
  };

  if (version === 'v1') {
    return <V1App onSwitchToV2={() => switchVersion('v2')} />;
  }

  return <V2App onSwitchToV1={() => switchVersion('v1')} />;
}

export default App;
