export type YardLocationId = 'yard1' | 'yard2';

export interface YardHotspotTag {
  label: string;
  dotColor: string;
}

export interface YardHotspotMetric {
  label: string;
  value: string;
}

export interface YardHotspot {
  id: string;
  location: YardLocationId;
  /** X coordinate in the scene's logical environment image pixels */
  imgX: number;
  /** Y coordinate in the scene's logical environment image pixels */
  imgY: number;
  /** Short accessible label for trigger button announcements */
  shortName: string;
  title: string;
  tags: readonly YardHotspotTag[];
  description: string;
  metrics: readonly YardHotspotMetric[];
}

export interface EnvImageRect {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: number;
}

/**
 * Four interactive lauls.in information hotspots anchored to the exact landmarks
 * on Location 1 (`Isometric_Industrial_Logistics_Complex_0759c874.png`, 1941x810):
 *  1. Blue-roofed warehouse (top-left)
 *  2. Solar-powered corporate HQ & green EV campus (top-right)
 *  3. Heavy steel coil & crane yard (bottom-left)
 *  4. Multi-modal railway & freight terminal (center-right)
 */
export const YARD1_HOTSPOTS: readonly YardHotspot[] = [
  {
    id: 'warehousing-hub',
    location: 'yard1',
    imgX: 772,
    imgY: 136,
    shortName: 'Warehousing & Distribution Hubs',
    title: 'Warehousing & Distribution Hubs',
    tags: [
      { label: '12 National Hubs', dotColor: '#16a34a' },
      { label: 'JIT Steel Supply', dotColor: '#eab308' },
    ],
    description:
      'Lauls operates 12 strategic warehousing and distribution hubs—including Tata Steel stockyards in Faridabad and Prithla—enabling Just-In-Time (JIT) supply to automotive and industrial plants.',
    metrics: [
      { label: 'Distribution network', value: '12 hubs pan-India' },
      { label: 'Dedicated fleet', value: '400+ heavy vehicles' },
      { label: 'Supply model', value: 'Just-In-Time (JIT)' },
    ],
  },
  {
    id: 'solar-ev-campus',
    location: 'yard1',
    imgX: 1522,
    imgY: 103,
    shortName: 'Solar Energy & Green EV Fleet',
    title: 'Solar Energy & Green EV Fleet',
    tags: [
      { label: '25 MW Solar', dotColor: '#16a34a' },
      { label: '55T Electric Trucks', dotColor: '#eab308' },
    ],
    description:
      'Headquartered in Faridabad since 1933, Lauls powers operations with 25 MW captive solar plants and deploys 35 zero-emission 55T electric trucks with 120 kW+ DC fast charging alongside LNG/CNG corridors.',
    metrics: [
      { label: 'Captive solar power', value: '25 MW' },
      { label: 'EV truck fleet', value: '35 × 55T (250 km)' },
      { label: 'Diesel-free target', value: '100% by 2027' },
    ],
  },
  {
    id: 'steel-coil-yard',
    location: 'yard1',
    imgX: 703,
    imgY: 582,
    shortName: 'Steel Logistics & Coil Yard',
    title: 'Steel Logistics & Coil Handling',
    tags: [
      { label: 'Heavy Coils', dotColor: '#16a34a' },
      { label: 'Tata Steel Partner', dotColor: '#eab308' },
    ],
    description:
      'Specialized heavy haulage and precision crane handling for bulk steel coils, ferro alloys, precision tubes, and over-dimensional industrial cargo with complete in-house fleet control.',
    metrics: [
      { label: 'Annual steel volume', value: '1,000,000+ MT' },
      { label: 'Precision tube capacity', value: '50,000+ MT/yr' },
      { label: 'Operating legacy', value: 'Since 1933' },
    ],
  },
  {
    id: 'rail-terminal',
    location: 'yard1',
    imgX: 1344,
    imgY: 470,
    shortName: 'Railways & Multi-Modal Freight',
    title: 'Railways & Multi-Modal Freight',
    tags: [
      { label: 'Multi-Modal Rail', dotColor: '#16a34a' },
      { label: 'RDSO Approved', dotColor: '#eab308' },
    ],
    description:
      'Integrated road-and-rail freight corridors backed by decades as an RDSO-approved manufacturer of Elastic Rail Clips, SGCI inserts, metal liners, and fish plates for Indian Railways.',
    metrics: [
      { label: 'Railway certification', value: 'RDSO Approved' },
      { label: 'Track components', value: 'ERCs, SGCI & liners' },
      { label: 'Green corridors', value: '800+ km LNG/CNG' },
    ],
  },
];

/**
 * Four interactive lauls.in information hotspots anchored to the landmarks
 * on Stage 4 / Location 2 (`part_2_e9305922.png` / `part_2_6672a6df.png`, 1855x848 logical):
 *  1. Heavy fleet & dispatch loading bays (top-left)
 *  2. Faridabad command & green EV operations building (top-right)
 *  3. Intermodal rail gantry terminal (center-right)
 *  4. Twin-gantry steel coil storage yard (bottom-center)
 */
export const YARD2_HOTSPOTS: readonly YardHotspot[] = [
  {
    id: 's4-dispatch-docks',
    location: 'yard2',
    imgX: 505,
    imgY: 88,
    shortName: 'Heavy Fleet & Dispatch Bays',
    title: 'Heavy Fleet & Dispatch Bays',
    tags: [
      { label: '400+ Heavy Vehicles', dotColor: '#16a34a' },
      { label: 'Zero 3P Dependency', dotColor: '#eab308' },
    ],
    description:
      'Dedicated pan-India heavy commercial bays engineered for bulk steel, ferro alloys, and over-dimensional industrial loads with strict Just-In-Time (JIT) plant dispatch.',
    metrics: [
      { label: 'Fleet capacity', value: '400+ owned assets' },
      { label: 'National hubs', value: '12 stockyard nodes' },
      { label: 'Service mode', value: 'JIT industrial delivery' },
    ],
  },
  {
    id: 's4-green-command',
    location: 'yard2',
    imgX: 1645,
    imgY: 72,
    shortName: 'Green Corridor & EV Operations',
    title: 'Green Corridor & EV Operations',
    tags: [
      { label: '35 EV Trucks (55T)', dotColor: '#16a34a' },
      { label: '25 MW Captive Solar', dotColor: '#eab308' },
    ],
    description:
      'Centralized dispatch from Faridabad NIT powering Delhi-NCR heavy haulage with 55-tonne zero-emission EV trucks, 120 kW+ DC fast chargers, and 25 MW solar power.',
    metrics: [
      { label: 'EV operating range', value: '250 km per charge' },
      { label: 'Fast charging', value: '120 kW+ DC hubs' },
      { label: 'Diesel-free pledge', value: '100% by 2027' },
    ],
  },
  {
    id: 's4-rail-gantry',
    location: 'yard2',
    imgX: 1260,
    imgY: 255,
    shortName: 'Intermodal Rail & Track Systems',
    title: 'Intermodal Rail & Track Systems',
    tags: [
      { label: 'Rail + Road Hub', dotColor: '#16a34a' },
      { label: 'RDSO Certified', dotColor: '#eab308' },
    ],
    description:
      'High-capacity gantry-served sidings linking multi-modal steel freight with Lauls’ RDSO-approved railway fastening systems including Elastic Rail Clips, SGCI inserts, and fish plates.',
    metrics: [
      { label: 'Rail standard', value: 'RDSO Approved' },
      { label: 'LNG / CNG reach', value: '800+ km corridors' },
      { label: 'Core components', value: 'ERCs, SGCI & plates' },
    ],
  },
  {
    id: 's4-coil-storage',
    location: 'yard2',
    imgX: 760,
    imgY: 625,
    shortName: 'Gantry Steel Coil Stockyard',
    title: 'Gantry Steel Coil Stockyard',
    tags: [
      { label: '1M+ MT Steel/yr', dotColor: '#16a34a' },
      { label: 'Faridabad & Prithla', dotColor: '#eab308' },
    ],
    description:
      'High-throughput gantry unloading and V-cradle steel coil staging supporting Tata Steel regional distribution, ferro alloys, precision wire rods, and 50,000+ MT/yr tube preservation.',
    metrics: [
      { label: 'Steel handled', value: '1,000,000+ MT/yr' },
      { label: 'Tube preservation', value: '50,000+ MT/yr' },
      { label: 'Key partner', value: 'Tata Steel Alloys' },
    ],
  },
];

export const ALL_YARD_HOTSPOTS: readonly YardHotspot[] = [
  ...YARD1_HOTSPOTS,
  ...YARD2_HOTSPOTS,
];

/**
 * Projects a calibrated image-space hotspot into CSS screen pixels
 * synchronized 1:1 with the 2D canvas and Three.js isometric camera.
 */
export function projectHotspotToScreen(
  hotspot: Pick<YardHotspot, 'imgX' | 'imgY'>,
  rect: Pick<EnvImageRect, 'x' | 'y' | 'zoom'>
): { x: number; y: number } {
  return {
    x: rect.x + hotspot.imgX * rect.zoom,
    y: rect.y + hotspot.imgY * rect.zoom,
  };
}
