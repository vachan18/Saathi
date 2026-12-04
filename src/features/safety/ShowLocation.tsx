import { AnimatePresence, m } from 'motion/react';
import { encode } from 'uqr';
import { MapPin, SpeakerHigh, X } from '@/ui/icons';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import { describeLocation, speakText } from '@/features/safety/speakLocation';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { formatDistance, googleMapsLink } from '@/lib/geo/geoMath';
import { useDarkStatusBar } from '@/shell/statusTone';
import { Pressable } from '@/ui/primitives';
import {
  setShowLocation,
  useShowLocationOpen as useOpen,
} from '@/features/safety/showLocationStore';

/**
 * "Show my location" — for when you can't speak (shock, injury, hearing or
 * speech impairment) or don't share a language with the person in front of
 * you. Show the screen to an auto driver, shopkeeper or police officer.
 */
export function ShowLocationOverlay() {
  const isOpen = useOpen();
  const { origin, address, nearby } = useRescueRuntime();
  useDarkStatusBar(isOpen);
  const point = origin ?? DEMO_ORIGIN;
  const landmark = nearby?.places.find((p) => p.distanceMeters < 600);
  const qr = encode(googleMapsLink(point), { ecc: 'M', border: 0 }).data;
  const cell = 150 / qr.length;
  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          className="fixed inset-0 z-[92] flex flex-col bg-ink px-6 pt-[calc(var(--sat)+12px)] pb-[calc(var(--sab)+20px)] text-white"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.1, 0.4, 0.4, 0.9] }}
          role="dialog"
          aria-label="Show my location"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 rounded-full bg-yellow px-3 py-1.5 text-[13px] font-extrabold text-ink uppercase">
              <MapPin className="size-4" weight="fill" /> Please help me
            </span>
            <Pressable
              onClick={() => {
                setShowLocation(false);
              }}
              aria-label="Close"
              className="grid size-11 place-items-center rounded-full bg-white/10"
            >
              <X className="size-5" weight="bold" />
            </Pressable>
          </div>
          <m.div
            className="mt-6"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <p className="text-[16px] font-semibold text-night-text-2">
              I am here · ನಾನು ಇಲ್ಲಿದ್ದೇನೆ · मैं यहाँ हूँ
            </p>
            <p className="font-display mt-2 text-[32px] leading-[1.1] font-extrabold text-yellow">
              {address?.short ?? 'Bengaluru'}
            </p>
            {landmark && (
              <p className="mt-3 text-[19px] leading-snug font-semibold">
                Near {landmark.name} · {formatDistance(landmark.distanceMeters)}
              </p>
            )}
          </m.div>
          <div className="flex flex-1 flex-col items-center justify-center">
            <m.div
              className="rounded-[24px] bg-white p-4"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 20,
                delay: 0.2,
              }}
            >
              <svg
                width="150"
                height="150"
                viewBox="0 0 150 150"
                role="img"
                aria-label="Map QR code"
                className="fill-ink"
              >
                {qr.flatMap((row, y) =>
                  row.map((on, x) =>
                    on ? (
                      <rect
                        key={`${String(x)}-${String(y)}`}
                        x={x * cell}
                        y={y * cell}
                        width={cell + 0.2}
                        height={cell + 0.2}
                      />
                    ) : null
                  )
                )}
              </svg>
            </m.div>
            <p className="mt-3 text-center text-[14px] text-night-text-2">
              Scan to open in Maps · {point.lat.toFixed(5)},{' '}
              {point.lng.toFixed(5)}
            </p>
          </div>
          <Pressable
            onClick={() => {
              speakText(
                describeLocation(
                  address?.short ?? null,
                  point,
                  nearby?.places ?? []
                )
              );
            }}
            className="font-display flex h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-yellow text-[17px] font-bold text-ink"
          >
            <SpeakerHigh className="size-5" weight="fill" /> Read it aloud
          </Pressable>
        </m.div>
      )}
    </AnimatePresence>
  );
}
