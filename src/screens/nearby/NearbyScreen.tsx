import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Flame, Hospital, Navigation, Phone, Shield } from '@/ui/icons';
import type { IconType } from '@/ui/icons';
import { MapView, type MapMarker } from '@/components/map/MapView';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import {
  DEMO_ORIGIN,
  FALLBACK_LINE_BY_KIND,
  HELPLINES,
  type PlaceKind,
} from '@/lib/geo/bengaluru';
import { directionsLink, formatDistance, formatEta } from '@/lib/geo/geoMath';
import { Pressable, SectionLabel } from '@/ui/primitives';
import { cn } from '@/utils/cn';
import { haptic } from '@/ui/motion';

const FILTERS: readonly { value: PlaceKind | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'hospital', label: 'Hospitals' },
  { value: 'police', label: 'Police' },
  { value: 'fire', label: 'Fire' },
];

const KIND_META: Record<
  PlaceKind,
  { Icon: IconType; tint: string; marker: MapMarker['kind'] }
> = {
  hospital: {
    Icon: Hospital,
    tint: 'bg-sunken text-ink',
    marker: 'hospital',
  },
  police: {
    Icon: Shield,
    tint: 'bg-sunken text-ink',
    marker: 'station',
  },
  fire: { Icon: Flame, tint: 'bg-sunken text-ink', marker: 'fire' },
};

export function NearbyScreen() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#helplines') {
      window.setTimeout(() => {
        document
          .getElementById('helplines')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 450);
    }
  }, [hash]);
  const { origin, nearby, address } = useRescueRuntime();
  const [filter, setFilter] = useState<PlaceKind | 'all'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const select = (id: string, scroll: boolean) => {
    setSelected(id);
    haptic(8);
    if (scroll) {
      document
        .getElementById(`place-${id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  const center = origin ?? DEMO_ORIGIN;

  const list = useMemo(
    () =>
      (nearby?.places ?? [])
        .filter((p) => filter === 'all' || p.kind === filter)
        .slice(0, 12),
    [nearby, filter]
  );
  const markers = useMemo<MapMarker[]>(
    () => [
      ...list.slice(0, 8).map((p) => ({
        id: p.id,
        position: p,
        kind: KIND_META[p.kind].marker,
        selected: p.id === selected,
        label:
          p.id === selected
            ? p.name.length > 24
              ? `${p.name.slice(0, 22)}…`
              : p.name
            : undefined,
      })),
      { id: 'self', position: center, kind: 'puck' as const },
    ],
    [list, center, selected]
  );

  const selectedPlace = list.find((p) => p.id === selected);
  return (
    <div className="h-full overflow-y-auto pb-[calc(var(--sab)+96px)] no-scrollbar">
      <div className="sticky top-0 z-0 h-[340px]">
        <MapView
          className="absolute inset-0"
          theme="light"
          center={center}
          zoom={14}
          markers={markers}
          fit={{
            key: `${filter}-${String(list.length)}-${nearby?.source ?? ''}-${selected ?? ''}`,
            points: selectedPlace
              ? [center, selectedPlace]
              : [center, ...list.slice(0, 5)],
          }}
          onMarkerClick={(id) => {
            if (id !== 'self') select(id, true);
          }}
          padding={{ top: 150, bottom: 70, left: 70, right: 70 }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-paper to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-paper to-transparent" />
        <div className="absolute inset-x-4 top-[calc(var(--sat)+4px)] flex items-start gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold">Nearby help</h1>
            <p className="text-[14px] text-ink-2">
              {address?.area ?? 'Around you'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-8 rounded-t-[24px] bg-paper px-5 pt-4 shadow-[0_-10px_30px_-12px_rgb(44_47_58/.25)]">
        <span className="mx-auto -mt-1.5 mb-3 block h-1.5 w-10 rounded-full bg-line" />
        <div
          role="tablist"
          aria-label="Filter"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar"
        >
          {FILTERS.map((f) => (
            <Pressable
              key={f.value}
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => {
                setFilter(f.value);
              }}
              className={cn(
                'h-10 shrink-0 rounded-full px-4 text-[14.5px] font-semibold ring-1',
                filter === f.value
                  ? 'bg-ink text-yellow ring-ink'
                  : 'bg-surface ring-line'
              )}
            >
              {f.label}
            </Pressable>
          ))}
        </div>

        <ul className="mt-4 space-y-2.5">
          {list.length === 0 &&
            [0, 1, 2].map((i) => (
              <li key={i} className="skeleton h-[84px] rounded-[20px]" />
            ))}
          {list.map((p, i) => {
            const meta = KIND_META[p.kind];
            const line = p.phone ?? FALLBACK_LINE_BY_KIND[p.kind];
            return (
              <li
                key={p.id}
                id={`place-${p.id}`}
                onClick={() => {
                  select(p.id, false);
                }}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-[20px] bg-surface p-3 shadow-card ring-1 transition-shadow duration-300',
                  p.id === selected ? 'ring-2 ring-ink' : 'ring-line'
                )}
                style={{
                  animation: 'var(--animate-rise)',
                  animationDelay: `${String(i * 40)}ms`,
                }}
              >
                <span
                  className={cn(
                    'grid size-11 shrink-0 place-items-center rounded-[14px]',
                    meta.tint
                  )}
                >
                  <meta.Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[15.5px] leading-snug font-semibold">
                    {p.name}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-ink-3 tabular">
                    <span className="whitespace-nowrap">
                      {formatDistance(p.distanceMeters)} ·{' '}
                      {formatEta((p.distanceMeters * 1.35) / 5.5)}
                    </span>
                    {p.kind === 'hospital' && p.emergency && (
                      <span className="shrink-0 rounded-full bg-ink px-1.5 py-0.5 text-[12px] font-bold whitespace-nowrap text-yellow">
                        24×7 ER
                      </span>
                    )}
                  </p>
                </div>
                <a
                  href={directionsLink(p)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Directions to ${p.name}`}
                  className="grid size-10 place-items-center rounded-full bg-sunken"
                >
                  <Navigation className="size-[18px]" />
                </a>
                <a
                  href={`tel:${line}`}
                  aria-label={`Call ${p.phone ? p.name : line}`}
                  className="flex h-10 items-center gap-1 rounded-full bg-ink px-3 text-[13.5px] font-semibold text-white"
                >
                  <Phone className="size-4" />
                  {p.phone ? 'Call' : line}
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 px-1 text-[12px] text-ink-3">
          {nearby?.source === 'live'
            ? 'Live from OpenStreetMap'
            : 'Offline snapshot · OpenStreetMap, Bengaluru'}{' '}
          · distances as the crow flies
        </p>

        <SectionLabel className="mt-7 scroll-mt-4">
          <span id="helplines" />
          Helplines · free from any phone
        </SectionLabel>
        <div className="grid grid-cols-2 gap-2.5">
          {HELPLINES.map((h) => (
            <a
              key={h.number}
              href={`tel:${h.number}`}
              className={cn(
                'rounded-[18px] p-3.5 ring-1 transition-transform active:scale-[.97]',
                h.number === '112'
                  ? 'bg-sos text-white ring-sos'
                  : 'bg-surface shadow-card ring-line'
              )}
            >
              <p className="font-display text-[24px] leading-none font-bold tabular">
                {h.number}
              </p>
              <p className="mt-1.5 text-[14px] font-semibold">{h.label}</p>
              <p
                className={cn(
                  'text-[12.5px]',
                  h.number === '112' ? 'text-white/75' : 'text-ink-3'
                )}
              >
                {h.detail}
              </p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
