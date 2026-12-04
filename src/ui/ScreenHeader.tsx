import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { CaretLeft } from '@/ui/icons';
import { useDarkStatusBar } from '@/shell/statusTone';
import { Pressable } from '@/ui/primitives';

interface ScreenHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly right?: ReactNode;
  readonly onBack?: () => void;
  /** Tab roots have no back chevron. */
  readonly back?: boolean;
}

/** Dark screen header: charcoal bar, optional back chevron, bold title. */
export function ScreenHeader({
  title,
  subtitle,
  right,
  onBack,
  back = true,
}: ScreenHeaderProps) {
  const navigate = useNavigate();
  useDarkStatusBar(true);
  return (
    <header className="relative z-10 bg-ink px-2 pt-[calc(var(--sat)+4px)] pb-4 text-white">
      <div
        className={
          back ? 'flex items-center gap-1' : 'flex items-center gap-1 pl-3'
        }
      >
        {back && (
          <Pressable
            onClick={() => {
              if (onBack) onBack();
              else void navigate(-1);
            }}
            aria-label="Back"
            className="grid size-12 shrink-0 place-items-center rounded-full"
          >
            <CaretLeft className="size-6" weight="bold" />
          </Pressable>
        )}
        <m.div
          className="min-w-0 flex-1"
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, ease: [0.1, 0.4, 0.4, 0.9] }}
        >
          <h1 className="font-display truncate text-[22px] leading-tight font-bold">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-night-text-2">
              {subtitle}
            </p>
          )}
        </m.div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  );
}
