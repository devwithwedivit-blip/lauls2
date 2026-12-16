export interface EcosystemMetric {
  label: string;
  value: string;
}

export interface EcosystemServiceItem {
  id: string;
  title: string;
  tagline: string;
  category: string;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  overview: string;
  capabilities: readonly string[];
  metrics: readonly EcosystemMetric[];
  sustainabilityNote: string;
}

export const ECOSYSTEM_SERVICES: readonly EcosystemServiceItem[] = [
  {
    id: 'road-freight',
    title: 'Road Freight',
    tagline: 'Pan-India owned commercial fleet & green highway corridors',
    category: 'Heavy Surface Transport',
    imageUrl: '/assets/ecosystem/road-freight.png',
    imageWidth: 2000,
    imageHeight: 666,
    overview:
      'Lauls operates a dedicated pan-India fleet of over 400 heavy commercial vehicles engineered for bulk industrial freight, steel products, and over-dimensional cargo with zero third-party dependency. Alongside conventional heavy rigs, Lauls runs localized zero-emission 55T electric trucks across Delhi-NCR and long-haul LNG/CNG corridors.',
    capabilities: [
      '400+ company-owned heavy commercial trucks operating pan-India',
      'Zero third-party dependency for schedule integrity and payload security',
      'Dedicated 55T heavy-duty electric trucks (Rhino 5536EV) on Delhi-NCR routes',
      'Alternative fuel LNG & CNG corridors extending over 800 km nationwide',
    ],
    metrics: [
      { label: 'Owned fleet size', value: '400+ commercial vehicles' },
      { label: 'EV truck payload', value: '55 Tonnes (35 EV units)' },
      { label: 'LNG / CNG network', value: '800+ km corridors' },
      { label: 'Diesel-free goal', value: '100% by 2027' },
    ],
    sustainabilityNote:
      'Transitioning line-haul and regional corridors to electric, LNG, and CNG vehicles directly helps automotive and steel partners reduce Scope 3 supply chain emissions.',
  },
  {
    id: 'rail-logistics',
    title: 'Rail Logistics',
    tagline: 'Multi-modal rail freight & RDSO-approved track fastening systems',
    category: 'Railways & Infrastructure',
    imageUrl: '/assets/ecosystem/rail-logistics.png',
    imageWidth: 2000,
    imageHeight: 666,
    overview:
      'Lauls bridges heavy road transport with India’s railway backbone through integrated multi-modal freight hubs and decades of manufacturing leadership. As an RDSO-approved supplier to Indian Railways, Lauls manufactures mission-critical railway track fasteners and infrastructure components alongside rail-linked industrial logistics.',
    capabilities: [
      'Integrated road-to-rail multi-modal corridors for bulk steel and raw materials',
      'RDSO-approved manufacturer of Elastic Rail Clips (ERCs) and metal liners',
      'Production of SGCI inserts and fish plates supporting national rail networks',
      'Precision wire rods and engineered steel grades for railway applications',
    ],
    metrics: [
      { label: 'Railway approval', value: 'RDSO Approved Vendor' },
      { label: 'Track components', value: 'ERCs, SGCI, liners & plates' },
      { label: 'Operating heritage', value: '90+ years (since 1933)' },
      { label: 'Integration mode', value: 'Road + Rail multi-modal' },
    ],
    sustainabilityNote:
      'Shifting bulk industrial freight onto electrified rail sidings multiplies energy efficiency per tonne-kilometer across long national corridors.',
  },
  {
    id: 'steel-coil-transport',
    title: 'Steel Coil Transport',
    tagline: '1,000,000+ MT annual heavy steel, coil & ferro-alloy logistics',
    category: 'Heavy Industrial Cargo',
    imageUrl: '/assets/ecosystem/steel-coil-transport.png',
    imageWidth: 2000,
    imageHeight: 666,
    overview:
      'Moving over 1,000,000 Metric Tons of steel annually, Lauls specializes in engineered heavy-haulage for hot-rolled and cold-rolled steel coils, ferro alloys, precision tubes, and over-dimensional cargo. Purpose-built V-cradle flatbeds and heavy tie-down rigging protect coil integrity from mill to OEM plant.',
    capabilities: [
      'Over 1,000,000 MT of steel logistics managed annually across India',
      'Authorized TATA Steel Ferro Alloys distributor (ferro chrome, ferro manganese, silico manganese)',
      'Specialized V-cradle flatbed trailers and 55T electric coil haulers',
      'Precision and ERW tube preservation handling exceeding 50,000+ MT/year',
    ],
    metrics: [
      { label: 'Annual steel volume', value: '1,000,000+ MT' },
      { label: 'Tube preservation', value: '50,000+ MT / year' },
      { label: 'Alloy partner', value: 'Tata Steel Ferro Alloys' },
      { label: 'Payload rating', value: 'Up to 55T EV & heavy rigs' },
    ],
    sustainabilityNote:
      'Zero-emission electric coil flatbeds serve high-frequency steel shuttles between Faridabad, Prithla, and Delhi-NCR manufacturing belts.',
  },
  {
    id: 'sea-freight',
    title: 'Sea Freight',
    tagline: 'Multi-modal port connectivity & coastal industrial cargo links',
    category: 'Port & EXIM Connectivity',
    imageUrl: '/assets/ecosystem/sea-freight.png',
    imageWidth: 2000,
    imageHeight: 666,
    overview:
      'Extending Lauls’ domestic road and rail backbone toward maritime gateways, our multi-modal ecosystem coordinates heavy industrial freight between inland manufacturing belts, national distribution hubs, and port corridors for bulk steel, alloys, and export-import supply chains.',
    capabilities: [
      'Seamless inland-to-port linkage via owned 400+ heavy truck fleet and rail partners',
      'Heavy-lift and over-dimensional cargo coordination for industrial equipment and steel',
      'Consolidation and buffer staging at 12 strategic national stockyard hubs',
      'Synchronized container and break-bulk handoffs aligned with plant production schedules',
    ],
    metrics: [
      { label: 'Network backbone', value: '12 national hubs' },
      { label: 'Inland haulage', value: '400+ owned fleet assets' },
      { label: 'Cargo specialization', value: 'Steel, alloys & ODC' },
      { label: 'Dispatch discipline', value: 'Just-In-Time (JIT)' },
    ],
    sustainabilityNote:
      'Integrating coastal and rail-linked corridors reduces highway deadhead mileage while maintaining unified visibility across heavy industrial shipments.',
  },
  {
    id: 'ev-charging-station',
    title: 'EV Charging Station',
    tagline: '120 kW+ DC fast-charging hubs & 25 MW captive solar power',
    category: 'Clean Energy Infrastructure',
    imageUrl: '/assets/ecosystem/ev-charging-station.png',
    imageWidth: 1774,
    imageHeight: 887,
    overview:
      'To power its 35 heavy-duty 55-tonne electric trucks without range anxiety, Lauls operates dedicated high-speed DC fast-charging infrastructure (120 kW+) anchored around Faridabad NIT and Delhi-NCR corridors, backed by 25 MW of captive solar power generation.',
    capabilities: [
      'High-power 120 kW+ DC fast-charging installations built for heavy multi-axle EVs',
      'Supports 250 km operational range per charge on 55T industrial routes',
      'Powered by 25 MW captive solar power plant investments for clean energy sourcing',
      'Services high-frequency Faridabad–Palwal–Delhi NCR freight shuttles',
    ],
    metrics: [
      { label: 'Charger output', value: '120 kW+ DC fast charging' },
      { label: 'Captive solar', value: '25 MW clean generation' },
      { label: 'Range per charge', value: '~250 km (55T EV)' },
      { label: 'Active EV trucks', value: '35 heavy electric rigs' },
    ],
    sustainabilityNote:
      'Pairing 25 MW captive solar energy with proprietary DC fast charging drives Lauls’ commitment to a 100% diesel-free fleet by 2027.',
  },
  {
    id: 'warehousing',
    title: 'Warehousing',
    tagline: '12 strategic national distribution hubs & Tata Steel stockyards',
    category: 'Storage & Stockyards',
    imageUrl: '/assets/ecosystem/warehousing.png',
    imageWidth: 1774,
    imageHeight: 887,
    overview:
      'Lauls operates an interconnected network of 12 high-capacity national warehousing and stockyard hubs—including flagship facilities in Faridabad and Prithla serving as regional distribution centers for Tata Steel—engineered for Just-In-Time (JIT) supply to automotive and construction clients.',
    capabilities: [
      '12 strategic warehousing & distribution centers across key Indian industrial zones',
      'Regional Tata Steel logistics stockyards in Faridabad and Prithla, Haryana',
      'WAREX-certified warehouse logistics standards with coil and alloy preservation',
      'Just-In-Time (JIT) inventory staging for automotive stamping and OEM plants',
    ],
    metrics: [
      { label: 'National hubs', value: '12 strategic facilities' },
      { label: 'Key NCR yards', value: 'Faridabad & Prithla' },
      { label: 'Quality standard', value: 'WAREX certified' },
      { label: 'Fulfillment model', value: 'Just-In-Time (JIT)' },
    ],
    sustainabilityNote:
      'Regional stockyard proximity cuts last-mile haul distances and maximizes load consolidation on electric and green-fuel vehicles.',
  },
  {
    id: 'material-handling',
    title: 'Material Handling',
    tagline: 'Precision gantry cranes, coil cradles & damage-free yard transfers',
    category: 'Yard Cranes & Rigging',
    imageUrl: '/assets/ecosystem/material-handling.png',
    imageWidth: 1774,
    imageHeight: 887,
    overview:
      'Safe, rapid turnover of multi-tonne steel coils requires specialized lifting geometry and zero-impact yard choreography. Lauls equips its industrial stockyards with heavy-duty gantry and tower cranes, calibrated basket slings, and precision V-cradle saddles for damage-free loading and unloading.',
    capabilities: [
      'Heavy-capacity overhead gantry cranes and yard tower cranes for 20T–55T loads',
      'Calibrated basket slings and chain-securing rigs engineered for steel coils',
      'High-throughput bay turnarounds minimizing truck dwell time at docks',
      'Dedicated preservation handling for over 50,000+ MT/year of precision tubes',
    ],
    metrics: [
      { label: 'Annual coil throughput', value: '1,000,000+ MT' },
      { label: 'Precision tube care', value: '50,000+ MT / year' },
      { label: 'Rigging system', value: 'V-cradle & heavy slings' },
      { label: 'Yard headquarters', value: 'NIT Faridabad, Haryana' },
    ],
    sustainabilityNote:
      'Electrified yard cranes powered by solar generation eliminate idle diesel engine hours during loading and unloading cycles.',
  },
  {
    id: 'integrated-logistics',
    title: 'Integrated Logistics',
    tagline: 'End-to-end 3PL industrial orchestration since 1933',
    category: 'Unified Supply Chain',
    imageUrl: '/assets/ecosystem/integrated-logistics.png',
    imageWidth: 1774,
    imageHeight: 887,
    overview:
      'Founded in 1933 and headquartered at Plot 33-B, NIT, Faridabad, Lauls unites steel distribution, precision manufacturing, 12 warehousing hubs, 400+ trucks, EV fast-charging stations, and railway supply chains under one accountable industrial platform.',
    capabilities: [
      'Single-partner accountability from steel mill / stockyard to assembly line',
      'Serves automotive, Indian Railways, defense, construction, and renewable energy sectors',
      'Combines 55T EV shuttles, 800+ km LNG/CNG lanes, and pan-India road/rail assets',
      'Backed by over 2 million trees planted under Lauls’ corporate sustainability programs',
    ],
    metrics: [
      { label: 'Founded', value: '1933 (90+ years)' },
      { label: 'Headquarters', value: '33-B, NIT, Faridabad' },
      { label: 'Sectors served', value: 'Auto, Rail, Defense, Infra' },
      { label: 'Afforestation impact', value: '2,000,000+ trees planted' },
    ],
    sustainabilityNote:
      'Every shipment across Lauls’ ecosystem connects clean solar power, zero-emission EVs, and JIT hub optimization to build India’s next-generation green industrial supply chain.',
  },
];
