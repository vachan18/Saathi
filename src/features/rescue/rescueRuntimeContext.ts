import { createContext, useContext } from 'react';
import type { ResponderLive } from '@/features/rescue/rescueNetwork';
import type { AddressLabel } from '@/lib/geo/geocode';
import type { LatLng } from '@/lib/geo/geoMath';
import type { NearbyPlacesResult } from '@/lib/geo/places';

export interface RescueRuntimeValue {
  readonly origin: LatLng | null;
  readonly address: AddressLabel | null;
  readonly nearby: NearbyPlacesResult | null;
  readonly responders: readonly ResponderLive[];
  /** ms since the SOS went live and reached the network (null while offline). */
  readonly liveElapsedMs: number | null;
  readonly battery: number | null;
  readonly familyResponded: boolean;
}

export const RescueRuntimeContext = createContext<RescueRuntimeValue | null>(
  null
);

export function useRescueRuntime(): RescueRuntimeValue {
  const ctx = useContext(RescueRuntimeContext);
  if (!ctx)
    throw new Error(
      'useRescueRuntime must be used within RescueRuntimeProvider'
    );
  return ctx;
}
