import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusHUD } from './components/CampusHUD';
import { CAMPUS_LOCATIONS, LocationId } from './data/campusData';
import { LabelScreenPos, SchoolSceneController } from './scene/SchoolScene';

const LABELED_LOCATIONS = CAMPUS_LOCATIONS.filter((loc) => loc.showLabel);

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SchoolSceneController | null>(null);
  const labelElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [activeId, setActiveId] = useState<LocationId>('overview');
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [menuOpen, setMenuOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true,
  );
  const [contextLost, setContextLost] = useState<boolean>(false);

  const handleSelectLocation = useCallback((id: LocationId) => {
    setActiveId(id);
    const target = CAMPUS_LOCATIONS.find((l) => l.id === id);
    if (target && controllerRef.current) {
      controllerRef.current.focusLocation(target);
    }
  }, []);

  const handleTimeChange = useCallback((hour: number) => {
    setTimeOfDay(hour);
    controllerRef.current?.setTimeOfDay(hour);
  }, []);

  const handleUpdateLabels = useCallback((positions: LabelScreenPos[]) => {
    for (const pos of positions) {
      const el = labelElsRef.current[pos.id];
      if (!el) continue;
      if (pos.visible) {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -100%)`;
      } else {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      }
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new SchoolSceneController(container, {
      onSelectLocation: handleSelectLocation,
      onUpdateLabels: handleUpdateLabels,
      onWebGLContextLost: () => setContextLost(true),
      onWebGLContextRestored: () => setContextLost(false),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [handleSelectLocation, handleUpdateLabels]);

  const isNight = timeOfDay >= 18.25 || timeOfDay < 5.5;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#9bd3f5]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Floating clickable Thai building labels synced imperatively via transform */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 overflow-hidden transition-opacity duration-200 ${
          showLabels ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden={!showLabels}
      >
        {LABELED_LOCATIONS.map((loc) => {
          const isActive = activeId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelElsRef.current[loc.id] = el;
              }}
              type="button"
              onClick={() => handleSelectLocation(loc.id)}
              style={{
                opacity: 0,
                transform: 'translate3d(-999px, -999px, 0)',
                willChange: 'transform, opacity',
              }}
              className={`fixed left-0 top-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold shadow-md transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#18345e] text-white border border-[#fde68a]'
                  : isNight
                    ? 'bg-[#0f172a]/90 text-slate-100 border border-slate-600/80 hover:bg-[#1e293b]'
                    : 'bg-white/92 text-slate-900 border border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full border border-black/10"
                style={{ backgroundColor: loc.swatchColor }}
              />
              <span>{loc.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main HUD Overlay */}
      <CampusHUD
        activeId={activeId}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        menuOpen={menuOpen}
        onSelectLocation={handleSelectLocation}
        onTimeChange={handleTimeChange}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onToggleMenu={() => setMenuOpen((v) => !v)}
      />

      {/* Graceful fallback if WebGL context is lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 p-6 text-center text-white">
          <div className="max-w-sm space-y-2 rounded-2xl border border-slate-700 bg-slate-800 p-6">
            <h2 className="font-display text-lg font-semibold">กำลังกู้คืนการแสดงผล 3 มิติ</h2>
            <p className="text-sm text-slate-300">
              กรุณารอสักครู่หรือรีเฟรชหน้านี้หากแผนที่ยังไม่แสดงผล
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
