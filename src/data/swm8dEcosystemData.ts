export type EcoStageKey =
  | 'overview'
  | 'd1'
  | 'd2'
  | 'd3'
  | 'd4'
  | 'd5'
  | 'd6'
  | 'd7'
  | 'd8';

export interface Swm8DStage {
  key: EcoStageKey;
  code: string;
  stepNumber: number | null; // 1..8 for D1..D8, null for overview
  phaseTag: string;
  shortLabel: string;
  title: string;
  caption: string;
  detailedSteps: string[];
  inputStream: string;
  outputStream: string;
  complianceCheckpoint: string;
  accentHex: string;
  stationAngleRad?: number;
  camPos: [number, number, number];
  target: [number, number, number];
}

export const STATION_RING_RADIUS = 3.75;

function polarStation(angleDeg: number): {
  angleRad: number;
  target: [number, number, number];
  camPos: [number, number, number];
} {
  const angleRad = (angleDeg * Math.PI) / 180;
  const tx = Number((Math.cos(angleRad) * STATION_RING_RADIUS).toFixed(2));
  const tz = Number((Math.sin(angleRad) * STATION_RING_RADIUS).toFixed(2));
  // Position camera slightly outside and to the side of the station looking cleanly inward
  const camRadius = STATION_RING_RADIUS + 3.45;
  const camAngle = angleRad + 0.34;
  const cx = Number((Math.cos(camAngle) * camRadius).toFixed(2));
  const cz = Number((Math.sin(camAngle) * camRadius).toFixed(2));
  return {
    angleRad,
    target: [tx, 0.55, tz],
    camPos: [cx, 3.35, cz],
  };
}

const p1 = polarStation(0);
const p2 = polarStation(45);
const p3 = polarStation(90);
const p4 = polarStation(135);
const p5 = polarStation(180);
const p6 = polarStation(225);
const p7 = polarStation(270);
const p8 = polarStation(315);

export const SWM_8D_STAGES: Swm8DStage[] = [
  {
    key: 'overview',
    code: '8D',
    stepNumber: null,
    phaseTag: 'START TO END',
    shortLabel: 'Full 8D View',
    title: '8D Circular Solid Waste Management Ecosystem',
    caption:
      'Complete start-to-end SWM lifecycle across 8 integrated stages—from source segregation (D1) and GPS weighment (D2) through MRF, Composting, Biogas/CBG, RDF, and WtE to engineered SLF & Annual Returns (D8).',
    detailedSteps: [
      'Click any D1–D8 tab or tap directly on a 3D facility in the scene to fly the camera in.',
      'Use Play Tour to watch the full start-to-end waste journey automatically from D1 to D8.',
      'Drag to orbit 360° around the central Circular Recovery Hub and multi-stream conveyor ring.',
    ],
    inputStream: 'Mixed Municipal & Bulk Generator Waste Streams',
    outputStream: 'Recyclables, Compost, CBG, RDF, Power & Verified Returns',
    complianceCheckpoint: 'End-to-End CPCB / SPCB SWM Compliance Lifecycle',
    accentHex: '#10B981',
    camPos: [10.6, 7.8, 11.0],
    target: [0, 0.35, 0],
  },
  {
    key: 'd1',
    code: 'D1',
    stepNumber: 1,
    phaseTag: 'START · SOURCE',
    shortLabel: 'D1 Segregation',
    title: 'D1 · Source Generation & 3-Stream Segregation',
    caption:
      'The SWM process starts at Bulk Waste Generators (societies, campuses, malls, hotels, hospitals, industries) separating waste at source into Wet Biodegradable, Dry Recyclable, and Domestic Hazardous/Inert bins.',
    detailedSteps: [
      'Identify premises waste profile (kg/day or TPD) and verify BWG applicability under SWM Rules.',
      'Deploy color-coded 3-stream bins: Green (Wet Organic), Blue (Dry Recyclable), Red/Grey (Hazardous & Sanitary).',
      'Train housekeeping staff and maintain daily bin-level segregation discipline before dispatch.',
    ],
    inputStream: 'Daily Residential, Commercial & Institutional Waste',
    outputStream: 'Clean Unmixed Wet, Dry & Hazardous Fractions',
    complianceCheckpoint: 'BWG Registration on Official CPCB SWM Portal',
    accentHex: '#10B981',
    stationAngleRad: p1.angleRad,
    camPos: p1.camPos,
    target: p1.target,
  },
  {
    key: 'd2',
    code: 'D2',
    stepNumber: 2,
    phaseTag: 'LOGISTICS',
    shortLabel: 'D2 Collection',
    title: 'D2 · Compartmentalized Collection & GPS Weighment',
    caption:
      'Segregated waste is picked up by compartmentalized collection vehicles (and ScrapLine.in dry-waste channel partners), weighed on calibrated electronic weighbridges, and logged with digital manifests.',
    detailedSteps: [
      'Load wet, dry, and inert streams into dedicated vehicle compartments so streams never remix.',
      'Capture tare/gross weighment slips and GPS route timestamps at pickup and gate entry.',
      'Issue signed handover acknowledgements linking the generator to authorized processors.',
    ],
    inputStream: 'Source-Segregated Batches from Generators',
    outputStream: 'Weighed & Manifested Loads Routed to Processing',
    complianceCheckpoint: 'Monthly Weighment Registers & Handover Receipts',
    accentHex: '#38BDF8',
    stationAngleRad: p2.angleRad,
    camPos: p2.camPos,
    target: p2.target,
  },
  {
    key: 'd3',
    code: 'D3',
    stepNumber: 3,
    phaseTag: 'DRY RECOVERY',
    shortLabel: 'D3 MRF Sorting',
    title: 'D3 · Material Recovery Facility (MRF) & Recycling',
    caption:
      'Dry waste enters the MRF conveyor and optical/manual sorting lines where plastics, paper, cardboard, metals, and glass are graded, baled, and channelled to authorized recyclers via ScrapLine.in.',
    detailedSteps: [
      'Pass dry waste through trommels, conveyors, magnetic separators, and sorting stations.',
      'Compress clean paper, PET/HDPE plastics, metals, and glass into standardized recyclable bales.',
      'Dispatch bales to authorized recyclers and route non-recyclable combustibles onward to RDF.',
    ],
    inputStream: 'Segregated Dry Waste Stream',
    outputStream: 'Market-Grade Recyclable Bales + Dry Rejects for RDF',
    complianceCheckpoint: 'MRF Registration & ScrapLine.in Channel Agreements',
    accentHex: '#2563EB',
    stationAngleRad: p3.angleRad,
    camPos: p3.camPos,
    target: p3.target,
  },
  {
    key: 'd4',
    code: 'D4',
    stepNumber: 4,
    phaseTag: 'WET ORGANIC',
    shortLabel: 'D4 Composting',
    title: 'D4 · Aerobic Composting & Soil Nutrient Recovery',
    caption:
      'Organic wet waste undergoes controlled aerobic windrow or in-vessel composting with moisture and aeration monitoring, then passes through fine trommel screens to produce city compost.',
    detailedSteps: [
      'Form aerated windrows or load organic waste converters with balanced carbon-nitrogen ratio.',
      'Monitor core temperature (55–65°C), moisture, and periodic turning for pathogen-free curing.',
      'Screen cured compost to remove inert particles and pack quality-tested organic manure.',
    ],
    inputStream: 'Clean Biodegradable & Garden Wet Waste',
    outputStream: 'Screened Organic Compost for Landscaping & Farms',
    complianceCheckpoint: 'Composting Facility Registration & Batch Logs',
    accentHex: '#22C55E',
    stationAngleRad: p4.angleRad,
    camPos: p4.camPos,
    target: p4.target,
  },
  {
    key: 'd5',
    code: 'D5',
    stepNumber: 5,
    phaseTag: 'BIO-ENERGY',
    shortLabel: 'D5 Biogas/CBG',
    title: 'D5 · Anaerobic Biomethanation (Biogas & CBG)',
    caption:
      'High-energy kitchen and market wet waste enters sealed anaerobic digester domes to produce raw biogas, which is scrubbed of H₂S/CO₂ and compressed into clean Compressed Bio-Gas (CBG).',
    detailedSteps: [
      'Pulverize and slurry organic feedstock before feeding sealed anaerobic digester tanks.',
      'Capture methane-rich biogas inside double-membrane domes and scrub impurities in upgrading towers.',
      'Compress purified CBG into fuel cascades and recover fermented organic manure (FOM).',
    ],
    inputStream: 'High-Organic Food, Market & Canteen Wet Waste',
    outputStream: 'Clean CBG Fuel + Fermented Organic Manure (FOM)',
    complianceCheckpoint: 'Biogas / CBG Facility Registration & SPCB Consent',
    accentHex: '#14B8A6',
    stationAngleRad: p5.angleRad,
    camPos: p5.camPos,
    target: p5.target,
  },
  {
    key: 'd6',
    code: 'D6',
    stepNumber: 6,
    phaseTag: 'FUEL RECOVERY',
    shortLabel: 'D6 RDF Plant',
    title: 'D6 · Refuse Derived Fuel (RDF) Preparation',
    caption:
      'Non-recyclable high-calorific dry fractions (multi-layered packaging, textiles, sorting rejects) are shredded, air-classified, dried, and compacted into standardized RDF pellets/fluff.',
    detailedSteps: [
      'Remove residual metals and inert grit using magnetic and air-density separation.',
      'Shred high-calorific dry rejects to uniform particle size and reduce moisture content.',
      'Test Gross Calorific Value (GCV) and dispatch compacted RDF to cement kilns or WtE boilers.',
    ],
    inputStream: 'Non-Recyclable Combustible Dry Rejects from MRF',
    outputStream: 'High-Calorific RDF Fuel for Co-Processing & WtE',
    complianceCheckpoint: 'RDF Facility Registration & Cement Kiln Off-Take Logs',
    accentHex: '#F59E0B',
    stationAngleRad: p6.angleRad,
    camPos: p6.camPos,
    target: p6.target,
  },
  {
    key: 'd7',
    code: 'D7',
    stepNumber: 7,
    phaseTag: 'POWER OUTPUT',
    shortLabel: 'D7 Waste-to-Energy',
    title: 'D7 · Waste-to-Energy (WtE) Thermal Power & CEMS',
    caption:
      'Controlled high-temperature boilers convert RDF and residual combustibles into steam and grid electricity while multi-stage flue-gas scrubbers and CEMS maintain clean emission standards.',
    detailedSteps: [
      'Feed quality-checked RDF into thermal combustion or gasification chambers for steam generation.',
      'Drive steam turbines to export renewable baseload electricity to the grid or captive plant.',
      'Treat exhaust through baghouse filters & scrubbers with continuous emission monitoring (CEMS).',
    ],
    inputStream: 'RDF & Non-Recyclable High-Calorific Fractions',
    outputStream: 'Grid Electricity, Industrial Steam & Inert Bottom Ash',
    complianceCheckpoint: 'WtE Authorization, CEMS Logs & SPCB CTO Compliance',
    accentHex: '#F97316',
    stationAngleRad: p7.angleRad,
    camPos: p7.camPos,
    target: p7.target,
  },
  {
    key: 'd8',
    code: 'D8',
    stepNumber: 8,
    phaseTag: 'END · CLOSURE',
    shortLabel: 'D8 SLF & Returns',
    title: 'D8 · Sanitary Landfill (SLF) & SWM Annual Returns',
    caption:
      'The cycle closes safely: only verified non-recoverable inerts enter a lined Sanitary Landfill with leachate treatment, while all quantities are reconciled in the annual SWM Return filing.',
    detailedSteps: [
      'Dispose only non-biodegradable, non-recyclable processing inerts inside HDPE-lined SLF cells.',
      'Operate leachate collection, groundwater monitoring wells, and periodic landfill cover controls.',
      'Reconcile annual mass balance (Generated = Processed + Recycled + Disposed) and submit SWM Annual Return.',
    ],
    inputStream: 'Verified Process Inerts & Residual Ash (< 15%)',
    outputStream: 'Zero-Leakage Containment + Verified SWM Annual Return',
    complianceCheckpoint: 'SLF Authorization, Annual Return & Renewal Calendar',
    accentHex: '#A855F7',
    stationAngleRad: p8.angleRad,
    camPos: p8.camPos,
    target: p8.target,
  },
];

export const SWM_8D_SEQUENCE_KEYS: EcoStageKey[] = [
  'd1',
  'd2',
  'd3',
  'd4',
  'd5',
  'd6',
  'd7',
  'd8',
];
