export type UserRole = 'victim' | 'family' | 'helper';

export type ScreenId =
  | 'S-01'
  | 'S-02'
  | 'S-03'
  | 'S-04'
  | 'S-05'
  | 'S-06'
  | 'S-07'
  | 'S-08'
  | 'S-09'
  | 'S-10'
  | 'S-11'
  | 'S-12';

export interface NavRouteItem {
  readonly path: string;
  readonly label: string;
  readonly screenId: ScreenId;
  readonly description: string;
}
