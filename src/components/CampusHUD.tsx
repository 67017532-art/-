import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { CAMPUS_LOCATIONS, CampusLocation, LocationId } from '../data/campusData';

interface CampusHUDProps {
  activeId: LocationId;
  timeOfDay: number;
  showLabels: boolean;
  menuOpen: boolean;
  onSelectLocation: (id: LocationId) => void;
  onTimeChange: (hour: number) => void;
  onToggleLabels: () => void;
  onToggleMenu: () => void;
}

function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getPeriodInfo(hour: number): { label: string; isNight: boolean; isGolden: boolean } {
  if (hour >= 18.25 || hour < 5.5) {
    return { label: 'กลางคืน', isNight: true, isGolden: false };
  }
  if (hour >= 16.5 && hour < 18.25) {
    return { label: 'ยามเย็น', isNight: false, isGolden: true };
  }
  if (hour >= 5.5 && hour < 7.5) {
    return { label: 'ยามเช้า', isNight: false, isGolden: true };
  }
  return { label: 'กลางวัน', isNight: false, isGolden: false };
}

export function CampusHUD({
  activeId,
  timeOfDay,
  showLabels,
  menuOpen,
  onSelectLocation,
  onTimeChange,
  onToggleLabels,
  onToggleMenu,
}: CampusHUDProps) {
  const period = getPeriodInfo(timeOfDay);
  const isDark = period.isNight;
  const activeLocation: CampusLocation | undefined = CAMPUS_LOCATIONS.find((l) => l.id === activeId);

  const surfaceClass = isDark
    ? 'bg-[#0f172a]/92 text-slate-100 border border-slate-700/80 shadow-xl'
    : 'bg-white/94 text-slate-900 border border-slate-200/90 shadow-lg';

  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = isDark ? 'border-slate-700/70' : 'border-slate-200/80';

  const zoneOrder = ['ทิศเหนือ', 'โซนกลาง', 'ทิศใต้', 'ทิศตะวันตก', 'ทิศตะวันออก'];
  const groupedBuildings = zoneOrder.map((zone) => ({
    zone,
    items: CAMPUS_LOCATIONS.filter((loc) => loc.id !== 'overview' && loc.zone === zone),
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left compact toggle (when closed) + Top Center Title + Right Spacer */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {!menuOpen && (
            <button
              type="button"
              onClick={onToggleMenu}
              className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${surfaceClass} ${
                isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
              }`}
              aria-label="เปิดเมนูอาคาร"
            >
              <MapPin className="h-4 w-4 text-pink-500 shrink-0" />
              <span className="whitespace-nowrap">สถานที่</span>
              <ChevronRight className="h-4 w-4 opacity-70 shrink-0" />
            </button>
          )}
        </div>

        {/* School Header Title */}
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 transition-colors ${surfaceClass}`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#18345e] text-xs font-bold text-[#fde68a] font-display">
            สว
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold leading-tight whitespace-nowrap truncate">
              โรงเรียนสามพรานวิทยา
            </h1>
            <p className={`text-[11px] leading-tight whitespace-nowrap truncate ${subtleText}`}>
              Samphran Witthaya School
            </p>
          </div>
        </div>

        {/* Quick top-right actions (Reset Overview & Label Toggle) */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLabels}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer ${surfaceClass} ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
            title={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
            aria-label={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
          >
            {showLabels ? (
              <Eye className="h-4 w-4 text-sky-500" />
            ) : (
              <EyeOff className="h-4 w-4 opacity-60" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectLocation('overview')}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${surfaceClass} ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
            title="กลับมุมมองรวม"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">มุมมองรวม</span>
          </button>
        </div>
      </div>

      {/* Left Sidebar Building Menu */}
      <aside
        className={`pointer-events-auto fixed left-3 top-3 bottom-3 sm:left-4 sm:top-4 sm:bottom-4 z-30 flex w-[236px] flex-col rounded-2xl transition-transform duration-200 ease-out ${surfaceClass} ${
          menuOpen ? 'translate-x-0' : '-translate-x-[270px]'
        }`}
        aria-label="เมนูเลือกอาคาร"
      >
        <div className={`flex items-center justify-between border-b px-4 py-3 ${dividerClass}`}>
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="h-4 w-4 text-pink-500 shrink-0" />
            <h2 className="font-display text-sm font-semibold whitespace-nowrap truncate">
              อาคารและสถานที่
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleMenu}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
            }`}
            aria-label="ซ่อนเมนูอาคาร"
            title="ซ่อนเมนู"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="campus-scroll flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3">
          {/* Overview shortcut */}
          <button
            type="button"
            onClick={() => onSelectLocation('overview')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
              activeId === 'overview'
                ? 'bg-[#18345e] text-white'
                : isDark
                  ? 'text-slate-200 hover:bg-slate-800'
                  : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-emerald-500" />
            <span className="truncate">มุมมองรวมทั้งโรงเรียน</span>
          </button>

          {groupedBuildings.map((group) => (
            <div key={group.zone} className="space-y-1">
              <div className={`px-2.5 pt-1 text-[11px] font-medium ${subtleText}`}>
                {group.zone}
              </div>
              {group.items.map((loc) => {
                const isActive = activeId === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onSelectLocation(loc.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#18345e] text-white'
                        : isDark
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10"
                      style={{ backgroundColor: loc.swatchColor }}
                    />
                    <span className="truncate">{loc.nameTh}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className={`border-t px-4 py-2.5 text-[11px] leading-relaxed ${dividerClass} ${subtleText}`}>
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนมุมมอง
        </div>
      </aside>

      {/* Right Time Control Panel (กลางวัน / กลางคืน) */}
      <aside
        className={`pointer-events-auto fixed right-3 top-1/2 sm:right-4 z-30 -translate-y-1/2 flex w-[132px] flex-col items-center gap-3 rounded-2xl p-3.5 transition-colors ${surfaceClass}`}
        aria-label="แถบปรับเวลากลางวันกลางคืน"
      >
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            {isDark ? (
              <Moon className="h-5 w-5 text-indigo-400" />
            ) : period.isGolden ? (
              timeOfDay < 12 ? (
                <Sunrise className="h-5 w-5 text-amber-500" />
              ) : (
                <Sunset className="h-5 w-5 text-orange-500" />
              )
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
          </div>
          <div className="font-display text-lg font-semibold tabular-nums leading-tight">
            {formatHour(timeOfDay)}
          </div>
          <div className={`text-[11px] font-medium ${subtleText}`}>{period.label}</div>
        </div>

        {/* Horizontal smooth range slider for effortless scrubbing */}
        <div className="w-full">
          <input
            type="range"
            min={0}
            max={24}
            step={0.1}
            value={timeOfDay}
            onChange={(e) => onTimeChange(parseFloat(e.target.value))}
            aria-label="เลือกเวลาของวัน"
            className="time-slider w-full"
            style={{
              background:
                'linear-gradient(90deg, #1e293b 0%, #3b4f8c 22%, #fde08d 32%, #7dd3fc 50%, #fb923c 72%, #312e81 84%, #1e293b 100%)',
              borderRadius: '999px',
              height: '8px',
            }}
          />
          <div className={`mt-1 flex justify-between text-[10px] tabular-nums ${subtleText}`}>
            <span>00</span>
            <span>12</span>
            <span>24</span>
          </div>
        </div>

        {/* Quick presets: Day / Sunset / Night */}
        <div className="flex w-full flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onTimeChange(10.5)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              !isDark && !period.isGolden
                ? 'bg-amber-500 text-white'
                : isDark
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sun className="h-3.5 w-3.5 shrink-0" />
            <span>กลางวัน</span>
          </button>
          <button
            type="button"
            onClick={() => onTimeChange(17.5)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              period.isGolden
                ? 'bg-orange-500 text-white'
                : isDark
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sunset className="h-3.5 w-3.5 shrink-0" />
            <span>ยามเย็น</span>
          </button>
          <button
            type="button"
            onClick={() => onTimeChange(21.0)}
            className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              isDark
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Moon className="h-3.5 w-3.5 shrink-0" />
            <span>กลางคืน</span>
          </button>
        </div>
      </aside>

      {/* Bottom Selected Building Info Strip */}
      <div className="flex justify-center">
        {activeLocation && activeLocation.id !== 'overview' && (
          <div
            className={`pointer-events-auto flex max-w-[540px] items-center justify-between gap-4 rounded-2xl px-4 py-3 sm:px-5 transition-colors ${surfaceClass}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10"
                  style={{ backgroundColor: activeLocation.swatchColor }}
                />
                <span className="font-display text-sm font-semibold truncate">
                  {activeLocation.nameTh}
                </span>
                <span aria-hidden="true" className={subtleText}>·</span>
                <span className={`whitespace-nowrap ${subtleText}`}>{activeLocation.zone}</span>
              </div>
              <p className={`mt-1 text-xs leading-relaxed ${subtleText}`}>
                {activeLocation.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectLocation('overview')}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              ดูทั้งโรงเรียน
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
