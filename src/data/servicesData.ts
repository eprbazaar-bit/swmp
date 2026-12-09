import { AppRoute, SITE_CONFIG } from '../config/siteConfig';

export type ServiceCategory =
  | 'All'
  | 'Generator Compliance'
  | 'Processing Facilities'
  | 'Documentation & Advisory';

export interface ServiceModule {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  category: Exclude<ServiceCategory, 'All'>;
  route: AppRoute;
  summary: string;
  deliverables: string[];
  typicalEntities: string;
  turnaroundNote: string;
  featuredImage?: string;
  imageAlt?: string;
}

export const SERVICE_MODULES: ServiceModule[] = [
  {
    id: 'bwg',
    index: '01',
    title: 'Bulk Waste Generator (BWG)',
    shortTitle: 'BWG Registration',
    category: 'Generator Compliance',
    route: '/bwg-registration',
    summary:
      'End-to-end registration preparation, waste segregation mapping, and compliance readiness for hotels, hospitals, malls, tech parks, universities, and large residential societies.',
    deliverables: [
      'Applicability assessment based on daily generation & floor area',
      'On-site wet waste processing or authorized collector agreement readiness',
      'Document collation for SWM registration & annual reporting',
    ],
    typicalEntities: 'Campuses, Commercial Complexes, Hospitality, Healthcare, RWAs',
    turnaroundNote: 'Structured dossier preparation before portal submission',
    featuredImage: SITE_CONFIG.images.bwgCampus,
    imageAlt:
      'Modern sustainable commercial campus with enclosed clean waste segregation station for Bulk Waste Generator compliance',
  },
  {
    id: 'waste-processing-facility',
    index: '02',
    title: 'Waste Processing Facility',
    shortTitle: 'Waste Processing',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Integrated registration assistance and technical documentation structuring for multi-stream municipal and commercial solid waste processing plants.',
    deliverables: [
      'Process flow diagrams and installed capacity documentation',
      'Consent, land-use, and environmental compliance dossier alignment',
      'Mass-balance logbook structures for monthly and annual reporting',
    ],
    typicalEntities: 'Integrated SWM Parks, Private Processing Operators, ULB Contractors',
    turnaroundNote: 'Aligned to plant capacity and state-level operational workflows',
  },
  {
    id: 'mrf-facility',
    index: '03',
    title: 'Material Recovery Facility (MRF)',
    shortTitle: 'MRF Facility',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Dedicated compliance setup, sorting bay documentation, and dry-waste traceability workflows for manual, semi-automated, and optical Material Recovery Facilities.',
    deliverables: [
      'Dry recyclable sorting capacity and baling output documentation',
      'Recycler dispatch register and channel partner linkage via ScrapLine.in',
      'Portal onboarding assistance and periodic recovery logs',
    ],
    typicalEntities: 'MRF Operators, Dry Waste Collection Centers, Recycling Aggregators',
    turnaroundNote: 'Includes ScrapLine.in downstream recycling channel mapping',
    featuredImage: SITE_CONFIG.images.mrfFacility,
    imageAlt:
      'Interior of a modern Material Recovery Facility with clean sorting conveyor belts and optical separation bays',
  },
  {
    id: 'rdf-facility',
    index: '04',
    title: 'RDF Facility',
    shortTitle: 'RDF Facility',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Technical documentation and compliance consultation for Refuse Derived Fuel (RDF) shredding, drying, and high-calorific fuel dispatch facilities supplying cement kilns and industrial boilers.',
    deliverables: [
      'Calorific value testing and moisture-grade specification templates',
      'Co-processing off-taker agreement and dispatch record structuring',
      'Facility registration dossier and annual mass-balance support',
    ],
    typicalEntities: 'RDF Processors, Cement Co-processing Feedstock Suppliers',
    turnaroundNote: 'Supports co-processing dispatch documentation',
  },
  {
    id: 'composting-facility',
    index: '05',
    title: 'Composting Facility',
    shortTitle: 'Composting Facility',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Registration support and quality logbook systems for windrow, aerated static pile, vermicomposting, and organic waste converter (OWC) facilities.',
    deliverables: [
      'Organic feedstock intake and curing batch record formats',
      'Compost quality parameters & fertilizer standards alignment checklist',
      'SWM facility registration documentation and annual return support',
    ],
    typicalEntities: 'Aerobic Compost Plants, OWC Operators, Agro-Waste Processors',
    turnaroundNote: 'Structured for both decentralized and centralized composting units',
  },
  {
    id: 'biogas-cbg-facility',
    index: '06',
    title: 'Biogas and CBG Facility',
    shortTitle: 'Biogas & CBG',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Compliance workflows and documentation assistance for anaerobic digestion plants converting segregated biodegradable solid waste into Biogas and Compressed Bio-Gas (CBG).',
    deliverables: [
      'Digester capacity, slurry management, and gas upgrading records',
      'Feedstock sourcing logs from Bulk Waste Generators and mandis',
      'SWM registration preparation and environmental reporting readiness',
    ],
    typicalEntities: 'Bio-CNG / CBG Developers, Biomethanation Plant Operators',
    turnaroundNote: 'Covers feedstock traceability and digestate disposal logs',
    featuredImage: SITE_CONFIG.images.compostingBiogas,
    imageAlt:
      'Modern Compressed Biogas and anaerobic digestion geodesic domes beside an enclosed composting hall',
  },
  {
    id: 'wte-facility',
    index: '07',
    title: 'Waste-to-Energy Facility',
    shortTitle: 'Waste-to-Energy',
    category: 'Processing Facilities',
    route: '/waste-facilities',
    summary:
      'Comprehensive SWM compliance documentation, ash disposal log alignment, and operational reporting support for thermal Waste-to-Energy power generation plants.',
    deliverables: [
      'Feedstock RDF / segregated non-recyclable intake log structure',
      'Bottom-ash and fly-ash utilization documentation checklist',
      'Annual return compilation and facility registration assistance',
    ],
    typicalEntities: 'WtE Power Plants, Thermal Recovery Concessionaires',
    turnaroundNote: 'Engineered for high-volume thermal recovery documentation',
  },
  {
    id: 'swm-annual-return',
    index: '08',
    title: 'SWM Annual Return Assistance',
    shortTitle: 'SWM Annual Return',
    category: 'Documentation & Advisory',
    route: '/swm-compliance',
    summary:
      'Accurate compilation, reconciliation, and submission preparation for yearly Solid Waste Management annual returns for both Bulk Waste Generators and Processing Facilities.',
    deliverables: [
      '12-month waste generation, processing, and transfer reconciliation',
      'Verification of weighbridge slips, recycler manifests, and compost logs',
      'Pre-submission validation to prevent discrepancies or rejection delays',
    ],
    typicalEntities: 'Registered BWGs, MRF/Compost/CBG/RDF/WtE Operators',
    turnaroundNote: 'Pre-deadline reconciliation calendar and data checks',
  },
  {
    id: 'waste-documentation',
    index: '09',
    title: 'Waste Management Documentation',
    shortTitle: 'Documentation',
    category: 'Documentation & Advisory',
    route: '/swm-compliance',
    summary:
      'Standardized SOPs, manifest registers, vendor MoUs, site layouts, and audit-ready environmental record packs tailored to Solid Waste Management requirements in India.',
    deliverables: [
      'Three-stream segregation SOPs and facility signage guidelines',
      'Authorized waste collector & recycler agreement templates',
      'Digital monthly logbook pack ready for third-party audits',
    ],
    typicalEntities: 'Corporates, Facility Managers, Environmental Officers',
    turnaroundNote: 'Audit-ready digital documentation kit',
  },
  {
    id: 'compliance-consultation',
    index: '10',
    title: 'Compliance Consultation',
    shortTitle: 'Compliance Advisory',
    category: 'Documentation & Advisory',
    route: '/swm-compliance',
    summary:
      'Independent private advisory from Nyanvi EcoClean Private Limited covering regulatory gap assessments, waste reduction roadmaps, and sustainable circular channel design.',
    deliverables: [
      'Gap analysis against Solid Waste Management compliance obligations',
      'Circular waste diversion planning with Waste Channel Partner ScrapLine.in',
      'Dedicated compliance desk support for multi-site Indian organizations',
    ],
    typicalEntities: 'Multi-location Enterprises, Real Estate Groups, Industrial Parks',
    turnaroundNote: 'Independent private consultation tailored per site',
  },
];

export interface SampleWorkflowPreset {
  id: string;
  label: string;
  entityType: string;
  sampleVolume: string;
  readinessScore: string;
  activeStage: string;
  steps: {
    name: string;
    detail: string;
    status: 'Prepared' | 'In Review' | 'Scheduled';
  }[];
  requiredDocs: string[];
}

/**
 * Clearly labelled sample data for interactive dashboard previews on the homepage.
 */
export const SAMPLE_WORKFLOW_PRESETS: SampleWorkflowPreset[] = [
  {
    id: 'bwg-campus',
    label: 'Bulk Waste Generator (Sample)',
    entityType: 'Commercial IT Park · Sample Profile',
    sampleVolume: '420 kg/day (Sample)',
    readinessScore: '4 / 5 Docs Ready',
    activeStage: 'Pre-Filing Verification',
    steps: [
      {
        name: 'Entity & Built-up Area Profile',
        detail: 'CIN/GST, occupancy capacity, and waste stream baseline',
        status: 'Prepared',
      },
      {
        name: 'Wet Waste Processing Plan',
        detail: 'On-site OWC layout or authorized compost partner MoU',
        status: 'Prepared',
      },
      {
        name: 'Dry Waste Channel Tie-up',
        detail: 'Segregated recyclable pickup mapped via ScrapLine.in',
        status: 'In Review',
      },
      {
        name: 'SWM Annual Return Register',
        detail: 'Monthly weighment & diversion ledger template initialized',
        status: 'Scheduled',
      },
    ],
    requiredDocs: [
      'Entity PAN / GST & Authorized Signatory Letter',
      'Premises Layout & Daily Waste Generation Estimate',
      'Wet Waste On-Site Processing or Vendor MoU',
      'Dry Recyclable Channel Agreement (e.g., ScrapLine.in)',
    ],
  },
  {
    id: 'mrf-plant',
    label: 'MRF Sorting Facility (Sample)',
    entityType: 'Dry Waste Material Recovery · Sample Profile',
    sampleVolume: '18 TPD Capacity (Sample)',
    readinessScore: '5 / 5 Docs Ready',
    activeStage: 'Ready for Portal Filing',
    steps: [
      {
        name: 'Facility Capacity & Equipment List',
        detail: 'Conveyors, hydraulic balers, shredders, and storage bays',
        status: 'Prepared',
      },
      {
        name: 'State Environmental Consent Records',
        detail: 'CTO / Authorization validity & site coordinates check',
        status: 'Prepared',
      },
      {
        name: 'Downstream Recycler Linkages',
        detail: 'Verified baled material off-take records via ScrapLine.in',
        status: 'Prepared',
      },
      {
        name: 'Annual Mass-Balance Ledger',
        detail: 'Inbound mixed dry waste vs. outbound sorted fractions',
        status: 'In Review',
      },
    ],
    requiredDocs: [
      'Facility Ownership / Lease & Site Geo-Coordinates',
      'Installed Machinery & Processing Capacity Sheet',
      'Valid Consent to Operate (CTO) & Fire Safety NOC',
      'Downstream Recycler / Channel Partner Dispatch Logs',
    ],
  },
  {
    id: 'cbg-compost',
    label: 'Biogas & CBG Plant (Sample)',
    entityType: 'Organic Biomethanation Unit · Sample Profile',
    sampleVolume: '25 TPD Organic (Sample)',
    readinessScore: '3 / 5 Docs Ready',
    activeStage: 'Documentation Assembly',
    steps: [
      {
        name: 'Anaerobic Digester Technical Sheet',
        detail: 'Feedstock intake specs, retention time, and CBG yield',
        status: 'Prepared',
      },
      {
        name: 'Organic Feedstock Supply MoUs',
        detail: 'Agreements with regional BWGs and agricultural markets',
        status: 'In Review',
      },
      {
        name: 'Digestate & Compost Quality Protocol',
        detail: 'FOM / LFOM testing schedule and storage compliance',
        status: 'In Review',
      },
      {
        name: 'Annual Environmental Return Pack',
        detail: 'Quarterly mass-balance & gas output consolidation',
        status: 'Scheduled',
      },
    ],
    requiredDocs: [
      'Process Flow Diagram & Digester Capacity Certificate',
      'PESO / Safety & State Pollution Control Consents',
      'Biodegradable Feedstock Sourcing Records',
      'Fermented Organic Manure (FOM) Disposal / Sales Ledger',
    ],
  },
  {
    id: 'rdf-wte',
    label: 'RDF / Waste-to-Energy (Sample)',
    entityType: 'Thermal & Fuel Recovery · Sample Profile',
    sampleVolume: '60 TPD Feedstock (Sample)',
    readinessScore: '4 / 5 Docs Ready',
    activeStage: 'Technical Audit Check',
    steps: [
      {
        name: 'RDF Specification & Calorific Logs',
        detail: 'GCV, moisture percentage, and non-recyclable segregation',
        status: 'Prepared',
      },
      {
        name: 'Co-Processing / Power Off-Take Docs',
        detail: 'Cement kiln dispatch slips or power plant intake logs',
        status: 'Prepared',
      },
      {
        name: 'Ash & Reject Disposal Records',
        detail: 'Authorized landfill / brick utilization tracking',
        status: 'In Review',
      },
      {
        name: 'SWM Annual Return Verification',
        detail: 'End-of-year facility tonnage reconciliation',
        status: 'Scheduled',
      },
    ],
    requiredDocs: [
      'Plant Commissioning & Rated Processing Capacity Proof',
      'RDF Lab Calorific & Moisture Analysis Reports',
      'Industrial Co-Processor / Cement Kiln Dispatch Manifests',
      'Emission Monitoring & Ash Management Records',
    ],
  },
];

export const RESOURCE_FAQS = [
  {
    q: 'Is SWM EPR BAZAAR a government portal or affiliated with CPCB?',
    a: 'No. SWM EPR BAZAAR is an independently operated private digital platform by Nyanvi EcoClean Private Limited. It is not affiliated with CPCB, MoEFCC, SPCB, or any government authority. Users can register directly on the official portal or engage our team for independent private preparation and documentation assistance.',
  },
  {
    q: 'Who typically qualifies as a Bulk Waste Generator (BWG) in India?',
    a: 'Under Solid Waste Management frameworks in India, entities such as commercial complexes, hotels, hospitals, educational institutions, IT parks, gated residential societies, and large event venues exceeding specified daily waste generation thresholds (typically 100 kg/day) or floor-area / water-consumption benchmarks are classified as Bulk Waste Generators. Exact applicability may also reflect local Urban Local Body (ULB) notifications.',
  },
  {
    q: 'What happens when I click the Register button on this platform?',
    a: 'Clicking Register or Register Now opens the official external registration portal (https://swmp.cpcb.gov.in/en/login?tenant=cpcb) in a new browser tab. If you prefer professional private assistance with document preparation and guided onboarding first, click "Want Us to Complete Your Registration?" to connect with Nyanvi EcoClean Private Limited.',
  },
  {
    q: 'How does Waste Channel Partner ScrapLine.in support SWM compliance?',
    a: 'ScrapLine.in acts as our dedicated Waste Channel Partner, assisting Bulk Waste Generators and facilities with organized dry waste collection, verified recycling connections, and traceable resource recovery linkages that strengthen compliance documentation.',
  },
  {
    q: 'Can Nyanvi EcoClean Private Limited assist with SWM Annual Returns for multiple facilities?',
    a: 'Yes. Our private compliance desk supports single-site and multi-state enterprises with monthly logbook standardization, weighment reconciliation, recycler manifest checks, and SWM Annual Return preparation.',
  },
];
