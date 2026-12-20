import { lazy, memo, Suspense, useState } from 'react';
import { Bug } from 'lucide-react';
import type { DebugBridge } from './types';

const DebugWindow = lazy(() => import('./DebugWindow'));

export default memo(function DebugControl(bridge: DebugBridge) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="map-control grid h-8 w-7 place-items-center" title="Debug · Herramientas de pruebas"
      aria-label="Debug" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(previous => !previous)}>
      <Bug size={16} aria-hidden="true" />
    </button>
    {open && <Suspense fallback={null}><DebugWindow {...bridge} close={() => setOpen(false)} /></Suspense>}
  </>;
});
