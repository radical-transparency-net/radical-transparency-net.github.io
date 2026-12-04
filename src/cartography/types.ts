/**
 * Core contracts for the 60-degree hex-lace transit cartography subsystem.
 * Keep this module framework-agnostic with zero React or data-layer imports.
 */

export type ThemeMode = 'light' | 'dark';

export type SemanticFamilyKey =
  | 'conformity'
  | 'conneg'
  | 'identity'
  | 'description'
  | 'structure'
  | 'lifecycle'
  | 'discovery'
  | 'transport'
  | 'deprecated';

export type EdgeStyleKey = 'declared' | 'inferred' | 'transport' | 'deprecated';

export type NodeKind =
  | 'resource'
  | 'concept'
  | 'representation'
  | 'pid'
  | 'profile'
  | 'metadata'
  | 'linkset'
  | 'api'
  | 'subset'
  | 'catalog'
  | 'sitemap'
  | 'robots'
  | 'version'
  | 'deprecated';

export type HexDirection = 'E' | 'SE' | 'SW' | 'W' | 'NW' | 'NE';

export type CompassPos = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type Point2D = [number, number];

export type TextAnchor = 'start' | 'middle' | 'end';

export type LinkTarget =
  | {
      kind: 'internal';
      to: string;
      label: string;
      description: string;
    }
  | {
      kind: 'external';
      url: string;
      label: string;
      description: string;
    };

export interface HexZoneSpec {
  id: string;
  label: string;
  shape: 'hex' | 'hex_hull' | 'rect';
  shade: 0 | 1 | 2;
  center?: Point2D;
  nodes?: string[];
  cells?: Point2D[] | [number, number, number, number];
  radius?: number;
  pad?: number;
  expand?: Partial<Record<HexDirection, number>>;
  label_edge?: HexDirection;
  label_side?: 'inside' | 'outside';
  label_t?: number;
  label_offset?: number;
  label_dx?: number;
  label_dy?: number;
  label_anchor?: TextAnchor;
  label_pos?: string;
}

export interface HexNodeSpec<L extends string = string> {
  col: number;
  row: number;
  kind: NodeKind;
  hub?: boolean;
  detached?: boolean;
  badge?: string;
  label?: string;
  label_pos?: CompassPos;
  label_dx?: number;
  label_dy?: number;
  linkRef?: L;
}

export interface HexEdgeSpec<L extends string = string> {
  from: string;
  to: string;
  rel: string;
  label?: string;
  family?: SemanticFamilyKey;
  style?: EdgeStyleKey;
  lane?: number;
  route?: Point2D[];
  label_seg?: number;
  label_t?: number;
  label_side?: 'top' | 'bottom' | 'left' | 'right';
  label_offset?: number;
  label_dx?: number;
  label_dy?: number;
  label_rotate?: boolean;
  label_anchor?: TextAnchor;
  linkRef?: L;
}

export interface HexMapPadding {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}

export interface HexMapSpec<L extends string = string> {
  id: string;
  title: string;
  grid?: { r?: number };
  padding?: HexMapPadding;
  zones?: HexZoneSpec[];
  nodes: Record<string, HexNodeSpec<L>>;
  edges: HexEdgeSpec<L>[];
}

export interface CartographyGridTokens {
  r: number;
  node_r: number;
  hub_r: number;
  hub_outer_r: number;
  lane_step: number;
  fillet_r: number;
  chevron_step: number;
}

export interface CartographySurfaceTokens {
  bg: string;
  card_bg: string;
  ink: string;
  muted: string;
  mesh_stroke: string;
  mesh_opacity: number;
  mesh_pin_opacity: number;
  node_fill: string;
  node_rim: string;
  zone_fill: string;
  zone_opacities: [number, number, number];
  zone_border_opacity: number;
  halo: string;
}

export interface CartographyEdgeStyleTokens {
  label: string;
  stroke_width: number;
  dasharray: string | null;
  chevron_scale: number;
}

export interface CartographyFamilyTokens {
  label: string;
  relations: string[];
  light: string;
  dark: string;
}

export interface CartographyNodeKindTokens {
  label: string;
  description: string;
}

export interface CartographyTokens {
  version: string;
  description: string;
  grid: CartographyGridTokens;
  surfaces: Record<ThemeMode, CartographySurfaceTokens>;
  styles: Record<EdgeStyleKey, CartographyEdgeStyleTokens>;
  families: Record<SemanticFamilyKey, CartographyFamilyTokens>;
  node_kinds: Record<NodeKind, CartographyNodeKindTokens>;
}

export type IconRole = 'stroke' | 'fill' | 'deprecated';

export type IconPrimitive =
  | {
      type: 'polygon';
      role: IconRole;
      points: string;
      strokeWidth?: number;
    }
  | {
      type: 'circle';
      role: IconRole;
      cx: number;
      cy: number;
      r: number;
      strokeWidth?: number;
    }
  | {
      type: 'line';
      role: IconRole;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      strokeWidth?: number;
    }
  | {
      type: 'path';
      role: IconRole;
      d: string;
      strokeWidth?: number;
    }
  | {
      type: 'rect';
      role: IconRole;
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      strokeWidth?: number;
    };

export interface ComputedLabelPlacement {
  lines: string[];
  x: number;
  y: number;
  yStart: number;
  lineHeight: number;
  anchor: TextAnchor;
  angleDeg: number;
  transform?: string;
}

export interface ComputedZone {
  id: string;
  shape: 'poly' | 'rect';
  shade: 0 | 1 | 2;
  points: Point2D[];
  bounds?: { x: number; y: number; width: number; height: number };
  label?: ComputedLabelPlacement;
}

export interface ComputedChevron {
  x: number;
  y: number;
  angleDeg: number;
  scale: number;
}

export interface ComputedEdge<L extends string = string> {
  index: number;
  from: string;
  to: string;
  rel: string;
  family: SemanticFamilyKey;
  style: EdgeStyleKey;
  pathD: string;
  spans: Array<[Point2D, Point2D]>;
  dockBead: Point2D;
  chevrons: ComputedChevron[];
  linkRef?: L;
}

export interface ComputedEdgeLabel<L extends string = string> extends ComputedLabelPlacement {
  edgeIndex: number;
  family: SemanticFamilyKey;
  rel: string;
  linkRef?: L;
}

export interface ComputedStation<L extends string = string> {
  id: string;
  cx: number;
  cy: number;
  kind: NodeKind;
  hub: boolean;
  detached: boolean;
  outerVertices?: Point2D[];
  innerVertices: Point2D[];
  radius: number;
  badge?: {
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
  };
  label?: string;
  linkRef?: L;
}

export interface ComputedNodeLabel<L extends string = string> extends ComputedLabelPlacement {
  nodeId: string;
  linkRef?: L;
}

export interface ComputedMapGeometry<L extends string = string> {
  id: string;
  title: string;
  width: number;
  height: number;
  originX: number;
  originY: number;
  zones: ComputedZone[];
  meshLines: string;
  meshPins: Point2D[];
  edges: ComputedEdge<L>[];
  stations: ComputedStation<L>[];
  edgeLabels: ComputedEdgeLabel<L>[];
  nodeLabels: ComputedNodeLabel<L>[];
}
