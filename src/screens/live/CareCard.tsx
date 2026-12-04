import { m } from 'motion/react';
import { FirstAid, NavigationArrow } from '@/ui/icons';
import { directionsLink, formatDistance } from '@/lib/geo/geoMath';
import type { CareRecommendation } from '@/lib/geo/specialty';
import { cn } from '@/utils/cn';

/** "Best place for this emergency" — specialist routing with a one-line reason. */
export function CareCard({
  rec,
  tone = 'night',
}: {
  readonly rec: CareRecommendation;
  readonly tone?: 'night' | 'light';
}) {
  const night = tone === 'night';
  return (
    <m.div
      layout
      key={rec.place.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.1, 0.4, 0.4, 0.9] }}
      className={cn(
        'mt-2.5 rounded-[16px] p-3.5 ring-1',
        night
          ? 'bg-night-3 text-white ring-night-line'
          : 'bg-surface text-ink ring-line'
      )}
    >
      <p
        className={cn(
          'text-[12px] font-bold tracking-[0.08em] uppercase',
          night ? 'text-yellow' : 'text-ink-3'
        )}
      >
        Best place for this emergency
      </p>
      <div className="mt-2 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-yellow text-ink">
          <FirstAid className="size-5" weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15.5px] leading-snug font-bold">
            {rec.place.name}
          </p>
          <p
            className={cn(
              'mt-0.5 text-[13px] leading-snug',
              night ? 'text-night-text-2' : 'text-ink-3'
            )}
          >
            <span
              className={cn(
                'mr-1.5 rounded-full px-1.5 py-0.5 text-[12px] font-bold',
                night ? 'bg-white/10 text-white' : 'bg-sunken text-ink'
              )}
            >
              {rec.label}
            </span>
            {formatDistance(rec.place.distanceMeters)} · {rec.reason}
          </p>
        </div>
        <a
          href={directionsLink(rec.place)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Directions to ${rec.place.name}`}
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-full',
            night ? 'bg-white/10' : 'bg-sunken'
          )}
        >
          <NavigationArrow className="size-[18px]" weight="fill" />
        </a>
      </div>
      {rec.alternative && (
        <p
          className={cn(
            'mt-2.5 border-t pt-2.5 text-[13px] leading-snug',
            night
              ? 'border-night-line text-night-text-2'
              : 'border-line text-ink-3'
          )}
        >
          <b className={night ? 'text-white' : 'text-ink'}>
            {rec.alternative.when}
          </b>{' '}
          {rec.alternative.label}: {rec.alternative.place.name} ·{' '}
          {formatDistance(rec.alternative.place.distanceMeters)}
        </p>
      )}
    </m.div>
  );
}
