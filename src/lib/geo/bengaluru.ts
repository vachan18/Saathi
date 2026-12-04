import type { LatLng } from '@/lib/geo/geoMath';

/**
 * Real Bengaluru reference data.
 * Facility names and coordinates come from OpenStreetMap (© OpenStreetMap
 * contributors, ODbL), queried via Overpass around Koramangala on 3 Dec 2026.
 * Phone numbers are included only where OSM lists one; otherwise the UI
 * routes the call to the national line (108 / 100 / 101) instead of guessing.
 * This snapshot is the offline fallback — the app queries Overpass live first.
 */

export type PlaceKind = 'hospital' | 'police' | 'fire';

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly kind: PlaceKind;
  readonly lat: number;
  readonly lng: number;
  readonly phone?: string;
  /** OSM `emergency=yes` — has a casualty / emergency department. */
  readonly emergency: boolean;
}

/** Demo pin: Mahayogi Vemana Road, Koramangala 4th Block (near Sony World Signal). */
export const DEMO_ORIGIN: LatLng & { readonly label: string } = {
  lat: 12.9352,
  lng: 77.6245,
  label: 'Mahayogi Vemana Road, Koramangala 4th Block',
};

export const BENGALURU_CENTER: LatLng = { lat: 12.9716, lng: 77.5946 };

export const PLACES_SNAPSHOT: readonly Place[] = [
  {
    id: 'h-stjohns',
    name: "St. John's Medical College Hospital",
    kind: 'hospital',
    lat: 12.92965,
    lng: 77.61859,
    emergency: true,
  },
  {
    id: 'h-stjohns-er',
    name: "St. John's Hospital — Emergency Ward",
    kind: 'hospital',
    lat: 12.93059,
    lng: 77.61862,
    emergency: true,
  },
  {
    id: 'h-sanjay-gandhi',
    name: 'Sanjay Gandhi Accident & Trauma Hospital',
    kind: 'hospital',
    lat: 12.93564,
    lng: 77.59359,
    emergency: true,
  },
  {
    id: 'h-nimhans-er',
    name: 'NIMHANS Emergency Block',
    kind: 'hospital',
    lat: 12.94038,
    lng: 77.59454,
    emergency: true,
  },
  {
    id: 'h-jayadeva',
    name: 'Sri Jayadeva Institute of Cardiology',
    kind: 'hospital',
    lat: 12.91853,
    lng: 77.59925,
    emergency: true,
  },
  {
    id: 'h-sagar',
    name: 'Sagar Hospitals',
    kind: 'hospital',
    lat: 12.9279,
    lng: 77.59984,
    phone: '08042888888',
    emergency: true,
  },
  {
    id: 'h-lifecare',
    name: 'Life Care Hospital',
    kind: 'hospital',
    lat: 12.92397,
    lng: 77.61332,
    phone: '08026846677',
    emergency: true,
  },
  {
    id: 'h-karanth',
    name: 'Karanth Speciality Hospital',
    kind: 'hospital',
    lat: 12.91601,
    lng: 77.61936,
    emergency: true,
  },
  {
    id: 'h-pristine',
    name: 'Pristine Health Care',
    kind: 'hospital',
    lat: 12.93828,
    lng: 77.61868,
    emergency: true,
  },
  {
    id: 'h-phoenix',
    name: 'Phoenix Hospital',
    kind: 'hospital',
    lat: 12.91661,
    lng: 77.64505,
    emergency: true,
  },
  {
    id: 'h-greenview',
    name: 'Greenview Medical Center',
    kind: 'hospital',
    lat: 12.91918,
    lng: 77.63814,
    emergency: true,
  },
  {
    id: 'h-hcg',
    name: 'HCG Koramangala',
    kind: 'hospital',
    lat: 12.93433,
    lng: 77.62288,
    emergency: false,
  },
  {
    id: 'h-apollo-spectra',
    name: 'Apollo Spectra Hospitals',
    kind: 'hospital',
    lat: 12.93382,
    lng: 77.62016,
    emergency: false,
  },
  {
    id: 'h-acura',
    name: 'Acura Speciality Hospital',
    kind: 'hospital',
    lat: 12.93532,
    lng: 77.62055,
    phone: '+918041105151',
    emergency: false,
  },
  {
    id: 'h-hosmat',
    name: 'Hosmat Hospitals',
    kind: 'hospital',
    lat: 12.96447,
    lng: 77.6143,
    phone: '+918025593796',
    emergency: false,
  },
  {
    id: 'h-philomena',
    name: "St. Philomena's Hospital",
    kind: 'hospital',
    lat: 12.96496,
    lng: 77.61114,
    phone: '08040164433',
    emergency: false,
  },
  {
    id: 'h-command',
    name: 'Command Hospital (Air Force)',
    kind: 'hospital',
    lat: 12.96388,
    lng: 77.62793,
    emergency: false,
  },
  {
    id: 'p-koramangala',
    name: 'Koramangala Police Station',
    kind: 'police',
    lat: 12.9411,
    lng: 77.62141,
    emergency: true,
  },
  {
    id: 'p-madiwala-traffic',
    name: 'Madiwala Traffic Police Station',
    kind: 'police',
    lat: 12.92101,
    lng: 77.62067,
    phone: '+918022942568',
    emergency: true,
  },
  {
    id: 'p-adugodi',
    name: 'Adugodi Police Station',
    kind: 'police',
    lat: 12.93923,
    lng: 77.61017,
    emergency: true,
  },
  {
    id: 'p-adugodi-traffic',
    name: 'Adugodi Traffic Police Station',
    kind: 'police',
    lat: 12.94157,
    lng: 77.60876,
    phone: '08022943119',
    emergency: true,
  },
  {
    id: 'p-viveknagar',
    name: 'Viveknagar Police Station',
    kind: 'police',
    lat: 12.95187,
    lng: 77.62235,
    emergency: true,
  },
  {
    id: 'f-jayanagar',
    name: 'Jayanagara Fire Station',
    kind: 'fire',
    lat: 12.9338,
    lng: 77.60029,
    emergency: true,
  },
  {
    id: 'f-sarjapur',
    name: 'Sarjapura Road Fire Station',
    kind: 'fire',
    lat: 12.91681,
    lng: 77.67386,
    emergency: true,
  },
  {
    id: 'f-cfo',
    name: 'Karnataka Fire & Emergency Services HQ',
    kind: 'fire',
    lat: 12.97284,
    lng: 77.61026,
    emergency: true,
  },
];

export interface Helpline {
  readonly number: string;
  readonly label: string;
  readonly detail: string;
}

/** National & Karnataka helplines (verified public numbers). */
export const HELPLINES: readonly Helpline[] = [
  { number: '112', label: 'Emergency', detail: 'Police · Fire · Ambulance' },
  { number: '108', label: 'Ambulance', detail: 'Arogya Kavacha, free' },
  { number: '100', label: 'Police', detail: 'Bengaluru City Police' },
  { number: '101', label: 'Fire', detail: 'Fire & Emergency Services' },
  { number: '1091', label: 'Women (police)', detail: 'Women helpline, police' },
  { number: '181', label: 'Women', detail: 'Women helpline, 24×7' },
  { number: '1098', label: 'Child', detail: 'Childline' },
  { number: '1033', label: 'Highway', detail: 'NHAI road accidents' },
  { number: '14567', label: 'Elders', detail: 'Elder Line, senior citizens' },
  {
    number: '104',
    label: 'Health advice',
    detail: 'Arogya Sahayavani (Karnataka)',
  },
  {
    number: '14416',
    label: 'Mental health',
    detail: 'Tele-MANAS, free & confidential',
  },
  {
    number: '1930',
    label: 'Cyber fraud',
    detail: 'National cybercrime helpline',
  },
];

export const FALLBACK_LINE_BY_KIND: Record<PlaceKind, string> = {
  hospital: '108',
  police: '100',
  fire: '101',
};
