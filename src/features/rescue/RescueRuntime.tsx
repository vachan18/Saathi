import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useEmergency } from '@/app/useEmergency';
import {
  openLiveChannel,
  type LiveMessage,
  type LiveSnapshot,
} from '@/features/rescue/liveShare';
import {
  computeResponderState,
  planResponders,
  type ResponderLive,
  type ResponderPlan,
} from '@/features/rescue/rescueNetwork';
import { useBattery, useNetworkStatus } from '@/hooks/useDeviceStatus';
import { useGuide } from '@/features/voice/useGuide';
import { formatEta } from '@/lib/geo/geoMath';
import { playCue } from '@/lib/sound';
import { pushIsland } from '@/shell/islandStore';
import {
  Ambulance,
  ChatText,
  Check,
  HandHeart,
  PoliceCar,
  User,
  UsersThree,
} from '@/ui/icons';
import {
  fallbackAddress,
  reverseGeocode,
  type AddressLabel,
} from '@/lib/geo/geocode';
import type { LatLng } from '@/lib/geo/geoMath';
import {
  fetchNearbyPlaces,
  snapshotNearby,
  type NearbyPlacesResult,
} from '@/lib/geo/places';
import { fetchRoute, type RouteResult } from '@/lib/geo/routing';
import { usePrefs } from '@/lib/prefs';

import {
  RescueRuntimeContext,
  type RescueRuntimeValue,
} from '@/features/rescue/rescueRuntimeContext';

export function RescueRuntimeProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const {
    locationState,
    refreshLocation,
    activeIncident,
    lastResolvedIncident,
    contacts,
    isOnline,
    reportHelperUpdate,
    reportContactResponse,
  } = useEmergency();
  const prefs = usePrefs();
  const battery = useBattery();
  const network = useNetworkStatus();

  const snapshot = locationState.snapshot;
  // Only move the origin for meaningful changes (~10 m), not GPS jitter.
  const originKey = snapshot
    ? `${snapshot.latitude.toFixed(4)},${snapshot.longitude.toFixed(4)}`
    : null;
  const origin = useMemo<LatLng | null>(() => {
    if (!originKey) return null;
    const [lat, lng] = originKey.split(',').map(Number);
    return lat !== undefined && lng !== undefined ? { lat, lng } : null;
  }, [originKey]);

  const [fetchedAddress, setFetchedAddress] = useState<{
    key: string;
    value: AddressLabel;
  } | null>(null);
  const [fetchedNearby, setFetchedNearby] = useState<{
    key: string;
    value: NearbyPlacesResult;
  } | null>(null);
  /** Responder plan + real routes, frozen per incident. */
  const [network$, setNetwork] = useState<{
    id: string;
    plans: readonly ResponderPlan[];
    routes: Readonly<Record<string, RouteResult>>;
  } | null>(null);
  const [liveStart, setLiveStart] = useState<{ id: string; at: number } | null>(
    null
  );
  const [now, setNow] = useState(() => Date.now());
  const [familyAccept, setFamilyAccept] = useState<{
    id: string;
    at: number;
  } | null>(null);

  // Acquire location on launch and whenever the demo pin is toggled.
  useEffect(() => {
    void refreshLocation();
  }, [refreshLocation, prefs.demoLocation]);

  // Address + nearby facilities for the current fix (instant fallback, then live data).
  useEffect(() => {
    if (!origin || !originKey) return;
    let cancelled = false;
    void reverseGeocode(origin).then((value) => {
      if (!cancelled) setFetchedAddress({ key: originKey, value });
    });
    void fetchNearbyPlaces(origin).then((value) => {
      if (!cancelled) setFetchedNearby({ key: originKey, value });
    });
    return () => {
      cancelled = true;
    };
  }, [origin, originKey]);

  const address = origin
    ? fetchedAddress?.key === originKey
      ? fetchedAddress.value
      : fallbackAddress(origin)
    : null;
  const nearby = useMemo(
    () =>
      origin
        ? fetchedNearby?.key === originKey
          ? fetchedNearby.value
          : snapshotNearby(origin)
        : null,
    [origin, originKey, fetchedNearby]
  );

  const activeId =
    activeIncident?.status === 'active' ? activeIncident.id : null;

  // Plan responders once per incident and fetch their real road routes in parallel.
  const plannedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!activeId || !origin || !nearby || plannedFor.current === activeId)
      return;
    plannedFor.current = activeId;
    const plans = planResponders(origin, nearby.places, contacts);
    void Promise.all(
      plans.map(
        async (p) => [p.id, await fetchRoute(p.origin, origin, p.mode)] as const
      )
    ).then((entries) => {
      setNetwork({ id: activeId, plans, routes: Object.fromEntries(entries) });
    });
  }, [activeId, origin, nearby, contacts]);

  // Heartbeat while live; also starts the responder clock once the SOS reaches the network.
  const isOnlineRef = useRef(isOnline);
  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);
  useEffect(() => {
    if (!activeId) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (isOnlineRef.current) {
        setLiveStart((prev) =>
          prev?.id === activeId ? prev : { id: activeId, at: t }
        );
      }
    };
    const id = window.setInterval(tick, 400);
    return () => {
      window.clearInterval(id);
    };
  }, [activeId]);

  const liveElapsedMs =
    liveStart?.id === activeId && activeId
      ? Math.max(0, now - liveStart.at)
      : null;
  const plans = network$?.id === activeId ? network$.plans : null;
  const routes = network$?.id === activeId ? network$.routes : null;
  const familyAcceptAt = familyAccept?.id === activeId ? familyAccept.at : null;

  const responders = useMemo<ResponderLive[]>(() => {
    if (!plans || !routes) return [];
    return plans.map((p) => {
      const route = routes[p.id] ?? null;
      if (liveElapsedMs === null) {
        return {
          ...p,
          route,
          status: p.kind === 'family' ? 'queued_offline' : 'pending',
          position: p.origin,
          heading: 0,
          progress: 0,
          etaSeconds: route?.durationSeconds ?? 0,
          distanceMeters: route?.distanceMeters ?? 0,
        };
      }
      const forced =
        p.kind === 'family' && familyAcceptAt !== null
          ? familyAcceptAt
          : undefined;
      return computeResponderState(
        p,
        route,
        liveElapsedMs,
        prefs.playbackSpeed,
        forced
      );
    });
  }, [plans, routes, liveElapsedMs, prefs.playbackSpeed, familyAcceptAt]);

  // Report status transitions into the incident state machine (timeline, orbit tier).
  const reportedRef = useRef<Record<string, string>>({});
  useEffect(() => {
    if (!activeId) {
      reportedRef.current = {};
      return;
    }
    for (const r of responders) {
      if (reportedRef.current[r.id] === r.status) continue;
      reportedRef.current[r.id] = r.status;
      if (r.kind === 'family' && r.contactId) {
        reportContactResponse(r.contactId, r.status);
      } else {
        reportHelperUpdate({
          id: r.id,
          name: r.name,
          status: r.status,
          orbitTier: r.orbitTier,
          distanceMeters: Math.round(r.distanceMeters),
          etaSeconds: Math.round(r.etaSeconds),
          detail: r.subtitle,
          updatedAt: Date.now(),
        });
      }
    }
  }, [responders, activeId, reportHelperUpdate, reportContactResponse]);

  // Milestone orchestration: calm voice line + soft chime + Dynamic Island card.
  const say = useGuide();
  const announced = useRef(new Set<string>());
  useEffect(() => {
    if (!activeId) {
      announced.current = new Set();
      return;
    }
    const once = (key: string, fn: () => void) => {
      const k = `${activeId}:${key}`;
      if (announced.current.has(k)) return;
      announced.current.add(k);
      fn();
    };
    if (!isOnline) {
      once('offline', () => {
        say('offline');
        pushIsland({
          title: 'No internet — SMS sent',
          detail: 'Your location went by text message',
          tone: 'warn',
          Icon: ChatText,
        });
      });
      return;
    }
    const incident = activeIncident;
    if (incident?.timeline.some((e) => e.type === 'CONTACTS_NOTIFIED')) {
      once('family-alerted', () => {
        playCue('sent');
        say('sent');
        pushIsland({
          title: 'Family alerted',
          detail: `${contacts.map((c) => c.name.split(' ')[0]).join(' & ')} can see your location`,
          tone: 'safe',
          Icon: UsersThree,
        });
      });
    }
    for (const r of responders) {
      const moving = r.status === 'accepted' || r.status === 'en_route';
      if (moving) {
        once(`accept-${r.id}`, () => {
          playCue('accepted');
          if (r.kind === 'ambulance') say('ambulance');
          if (r.kind === 'family') say('family');
          pushIsland({
            title:
              r.kind === 'family'
                ? `${r.name.split(' ')[0] ?? r.name} is on the way`
                : r.kind === 'ambulance'
                  ? 'Ambulance accepted'
                  : r.kind === 'police'
                    ? 'Police patrol responding'
                    : `${r.name} is coming`,
            detail: `${r.subtitle} · ${formatEta(r.etaSeconds)}`,
            tone:
              r.kind === 'family'
                ? 'family'
                : r.kind === 'volunteer'
                  ? 'safe'
                  : 'help',
            Icon:
              r.kind === 'ambulance'
                ? Ambulance
                : r.kind === 'police'
                  ? PoliceCar
                  : r.kind === 'family'
                    ? User
                    : HandHeart,
          });
        });
      }
      if (r.status === 'arrived') {
        once(`arrived-${r.id}`, () => {
          playCue('arrived');
          say('arrived');
          pushIsland({
            title: `${r.name.split(' ·')[0] ?? r.name} has arrived`,
            detail: 'Help is with you',
            tone: 'safe',
            Icon: Check,
          });
        });
      }
    }
  }, [activeId, activeIncident, responders, isOnline, contacts, say]);

  // Live channel to family devices.
  const liveStartRef = useRef<number | null>(null);
  const activeIdRef = useRef<string | null>(null);
  useEffect(() => {
    liveStartRef.current = liveStart?.at ?? null;
    activeIdRef.current = activeId;
  }, [liveStart, activeId]);
  const channelRef = useRef<ReturnType<typeof openLiveChannel> | null>(null);
  const latestSnapshotRef = useRef<LiveMessage>({ type: 'victim_idle' });
  useEffect(() => {
    const channel = openLiveChannel((msg) => {
      if (msg.type === 'request_state') {
        channel.post(latestSnapshotRef.current);
      } else if (msg.type === 'family_response') {
        const id = activeIdRef.current;
        const start = liveStartRef.current;
        if (id) {
          setFamilyAccept((prev) =>
            prev?.id === id
              ? prev
              : { id, at: Math.max(0, Date.now() - (start ?? Date.now())) }
          );
        }
      }
    });
    channelRef.current = channel;
    return () => {
      channel.close();
    };
  }, []);
  useEffect(() => {
    const incident =
      activeIncident?.status === 'active' ? activeIncident : null;
    let msg: LiveMessage;
    if (incident) {
      const snap: LiveSnapshot = {
        incidentId: incident.id,
        status: 'active',
        emergencyType: incident.emergencyType,
        bystanderMode: incident.bystanderMode,
        triggeredAt: incident.triggeredAt,
        userName: prefs.userName,
        location: origin,
        accuracyMeters: snapshot?.accuracyMeters ?? null,
        address: address?.short ?? 'Locating…',
        battery: battery.level,
        network: network.label,
        responders: responders.map((r) => ({
          id: r.id,
          kind: r.kind,
          name: r.name,
          subtitle: r.subtitle,
          status: r.status,
          etaSeconds: r.etaSeconds,
          position: r.position,
          heading: r.heading,
          path: r.route?.path ?? [],
          progress: r.progress,
        })),
        sentAt: Date.now(),
      };
      msg = { type: 'victim_state', snapshot: snap };
    } else if (lastResolvedIncident) {
      msg = {
        type: 'victim_state',
        snapshot: {
          incidentId: lastResolvedIncident.id,
          status: 'resolved_safe',
          emergencyType: lastResolvedIncident.emergencyType,
          bystanderMode: lastResolvedIncident.bystanderMode,
          triggeredAt: lastResolvedIncident.triggeredAt,
          resolvedAt: lastResolvedIncident.resolvedAt,
          userName: prefs.userName,
          location: origin,
          accuracyMeters: null,
          address: address?.short ?? '',
          battery: battery.level,
          network: network.label,
          responders: [],
          sentAt: Date.now(),
        },
      };
    } else {
      msg = { type: 'victim_idle' };
    }
    latestSnapshotRef.current = msg;
    if (isOnline || msg.type !== 'victim_state') {
      channelRef.current?.post(msg);
    }
  }, [
    activeIncident,
    lastResolvedIncident,
    responders,
    origin,
    address,
    battery.level,
    network.label,
    prefs.userName,
    snapshot?.accuracyMeters,
    isOnline,
  ]);

  const value = useMemo<RescueRuntimeValue>(
    () => ({
      origin,
      address,
      nearby,
      responders,
      liveElapsedMs,
      battery: battery.level,
      familyResponded: familyAcceptAt !== null,
    }),
    [
      origin,
      address,
      nearby,
      responders,
      liveElapsedMs,
      battery.level,
      familyAcceptAt,
    ]
  );

  return (
    <RescueRuntimeContext.Provider value={value}>
      {children}
    </RescueRuntimeContext.Provider>
  );
}
