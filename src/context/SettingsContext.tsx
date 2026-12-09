import React, { createContext, useContext, useEffect, useState } from 'react';
import { sanitizeWhatsAppDestination } from '../utils/whatsapp';

export interface ConfigurableFormField {
  key:
    | 'gstNumber'
    | 'panNumber'
    | 'facilityName'
    | 'dailyWasteGeneration'
    | 'processingCapacity'
    | 'existingRegistrationStatus'
    | 'additionalRequirements';
  label: string;
  enabled: boolean;
  required: boolean;
  placeholder: string;
}

export interface BwgRuleItem {
  id: string;
  title: string;
  description: string;
  referenceNote: string;
}

export interface AdminSiteSettings {
  whatsappDestination: string;
  companyName: string;
  businessPhone: string;
  emailAddress: string;
  officeAddress: string;
  workingHours: string;
  registrationCategories: string[];
  formFields: ConfigurableFormField[];
  bwgEligibilityRules: BwgRuleItem[];
  bwgRegulatoryNotice: string;
}

const STORAGE_KEY = 'swm_epr_bazaar_admin_settings_v1';

export const DEFAULT_ADMIN_SETTINGS: AdminSiteSettings = {
  whatsappDestination: '9197439103014',
  companyName: 'Nyanvi EcoClean Private Limited',
  businessPhone: '+91 7439103014',
  emailAddress: 'info@eprbazaar.com',
  officeAddress:
    '4th Floor, Saket Building, 44 Park Street, Mullick Bazar, Kolkata, West Bengal 700016.',
  workingHours: 'Monday to Saturday, 09:30 AM – 06:30 PM IST',
  registrationCategories: [
    'Bulk Waste Generator (BWG)',
    'Waste Processing Facility',
    'Material Recovery Facility (MRF)',
    'RDF Facility',
    'Composting Facility',
    'Biogas / CBG Facility',
    'Waste-to-Energy Facility',
    'Integrated SWM Facility',
    'Other',
  ],
  formFields: [
    {
      key: 'gstNumber',
      label: 'Company GST Number',
      enabled: true,
      required: false,
      placeholder: 'Optional (e.g., 19ABCDE1234F1Z5)',
    },
    {
      key: 'panNumber',
      label: 'PAN Number',
      enabled: true,
      required: false,
      placeholder: 'Optional (e.g., ABCDE1234F)',
    },
    {
      key: 'facilityName',
      label: 'Facility Name',
      enabled: true,
      required: false,
      placeholder: 'If applicable (e.g., East Zone MRF Unit)',
    },
    {
      key: 'dailyWasteGeneration',
      label: 'Daily Waste Generation',
      enabled: true,
      required: false,
      placeholder: 'If applicable (e.g., 150 kg/day)',
    },
    {
      key: 'processingCapacity',
      label: 'Processing Capacity',
      enabled: true,
      required: false,
      placeholder: 'If applicable (e.g., 20 TPD)',
    },
    {
      key: 'existingRegistrationStatus',
      label: 'Existing Registration Status',
      enabled: true,
      required: true,
      placeholder: 'Select current registration status',
    },
    {
      key: 'additionalRequirements',
      label: 'Additional Requirements',
      enabled: true,
      required: false,
      placeholder: 'Mention documentation, annual return, or ScrapLine.in linkage needs',
    },
  ],
  bwgEligibilityRules: [
    {
      id: 'waste-generation',
      title: 'Average Daily Solid Waste Generation Benchmark',
      description:
        'Commercial, institutional, hospitality, healthcare, or residential establishments generating solid waste above applicable central or municipal thresholds.',
      referenceNote:
        'Verify applicable daily kg/day threshold against the latest Solid Waste Management Rules and local Urban Local Body (ULB) bye-laws.',
    },
    {
      id: 'premises-footprint',
      title: 'Built-Up Area & Campus Scale Criteria',
      description:
        'Large gated communities, IT parks, shopping malls, educational campuses, and industrial estates exceeding notified built-up floor area or campus benchmarks.',
      referenceNote:
        'Municipal corporations and state authorities may notify specific floor-area or occupancy criteria; always confirm current local notifications.',
    },
    {
      id: 'water-utility',
      title: 'Utility Consumption & Institutional Category Criteria',
      description:
        'Entities notified under state or municipal solid waste frameworks based on average daily water consumption, hotel star rating, bed capacity, or market association scale.',
      referenceNote:
        'Verify current statutory applicability and local municipal circulars before filing.',
    },
  ],
  bwgRegulatoryNotice:
    'Eligibility benchmarks are provided for preliminary guidance only. Always verify applicable Bulk Waste Generator thresholds against current official Solid Waste Management Rules, CPCB/SPCB updates, and local Urban Local Body (ULB) notifications.',
};

interface SettingsContextValue {
  settings: AdminSiteSettings;
  updateSettings: (next: AdminSiteSettings) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_ADMIN_SETTINGS,
  updateSettings: () => {},
  resetSettings: () => {},
});

function loadSettingsFromStorage(): AdminSiteSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AdminSiteSettings>;
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      ...parsed,
      whatsappDestination: sanitizeWhatsAppDestination(
        parsed.whatsappDestination || DEFAULT_ADMIN_SETTINGS.whatsappDestination
      ),
      registrationCategories:
        Array.isArray(parsed.registrationCategories) && parsed.registrationCategories.length > 0
          ? parsed.registrationCategories
          : DEFAULT_ADMIN_SETTINGS.registrationCategories,
      formFields:
        Array.isArray(parsed.formFields) && parsed.formFields.length > 0
          ? parsed.formFields
          : DEFAULT_ADMIN_SETTINGS.formFields,
      bwgEligibilityRules:
        Array.isArray(parsed.bwgEligibilityRules) && parsed.bwgEligibilityRules.length > 0
          ? parsed.bwgEligibilityRules
          : DEFAULT_ADMIN_SETTINGS.bwgEligibilityRules,
    };
  } catch {
    return DEFAULT_ADMIN_SETTINGS;
  }
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AdminSiteSettings>(() => loadSettingsFromStorage());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [settings]);

  const updateSettings = (next: AdminSiteSettings) => {
    setSettings({
      ...next,
      whatsappDestination: sanitizeWhatsAppDestination(next.whatsappDestination),
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_ADMIN_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSiteSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
