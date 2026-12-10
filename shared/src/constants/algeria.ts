/**
 * Delivery in Algeria works per wilaya: couriers deliver either to the
 * customer's home or to their office in the wilaya (stop desk), with a
 * different price for each. Stores that sell in Algerian dinars use this
 * instead of shipping methods.
 */

export const WILAYA_CURRENCY = 'DZD';

/** True for stores whose orders are delivered per wilaya. */
export function usesWilayaDelivery(currency: string): boolean {
  return currency === WILAYA_CURRENCY;
}

export const DELIVERY_TYPES = ['HOME', 'OFFICE'] as const;
export type DeliveryType = (typeof DELIVERY_TYPES)[number];

/** Price zones used for the default delivery prices, from Algiers outwards. */
type DeliveryZone = 'algiers' | 'north' | 'highlands' | 'south' | 'farSouth';

/** Stop desk prices in DZD used when the owner uploads no price file: north and south. */
export const STANDARD_OFFICE_PRICE = { north: 500, south: 900 } as const;
/** Home delivery costs this much more than the stop desk. */
export const HOME_DELIVERY_EXTRA = 400;

const NORTH = {
  home: STANDARD_OFFICE_PRICE.north + HOME_DELIVERY_EXTRA,
  office: STANDARD_OFFICE_PRICE.north,
};
const SOUTH = {
  home: STANDARD_OFFICE_PRICE.south + HOME_DELIVERY_EXTRA,
  office: STANDARD_OFFICE_PRICE.south,
};

/**
 * Standard prices in DZD, for stores without a price file: the north
 * (Algiers, the coast and the highlands) and the south (the Sahara
 * wilayas). Owners can change them per wilaya.
 */
export const DEFAULT_WILAYA_PRICES: Record<DeliveryZone, { home: number; office: number }> = {
  algiers: NORTH,
  north: NORTH,
  highlands: NORTH,
  south: SOUTH,
  farSouth: SOUTH,
};

export interface Wilaya {
  /** Official number, 1 to 58. */
  code: number;
  name: string;
  nameAr: string;
  zone: DeliveryZone;
}

export const ALGERIA_WILAYAS: readonly Wilaya[] = [
  { code: 1, name: 'Adrar', nameAr: 'أدرار', zone: 'farSouth' },
  { code: 2, name: 'Chlef', nameAr: 'الشلف', zone: 'north' },
  { code: 3, name: 'Laghouat', nameAr: 'الأغواط', zone: 'highlands' },
  { code: 4, name: 'Oum El Bouaghi', nameAr: 'أم البواقي', zone: 'highlands' },
  { code: 5, name: 'Batna', nameAr: 'باتنة', zone: 'highlands' },
  { code: 6, name: 'Béjaïa', nameAr: 'بجاية', zone: 'north' },
  { code: 7, name: 'Biskra', nameAr: 'بسكرة', zone: 'highlands' },
  { code: 8, name: 'Béchar', nameAr: 'بشار', zone: 'south' },
  { code: 9, name: 'Blida', nameAr: 'البليدة', zone: 'north' },
  { code: 10, name: 'Bouira', nameAr: 'البويرة', zone: 'north' },
  { code: 11, name: 'Tamanrasset', nameAr: 'تمنراست', zone: 'farSouth' },
  { code: 12, name: 'Tébessa', nameAr: 'تبسة', zone: 'highlands' },
  { code: 13, name: 'Tlemcen', nameAr: 'تلمسان', zone: 'north' },
  { code: 14, name: 'Tiaret', nameAr: 'تيارت', zone: 'highlands' },
  { code: 15, name: 'Tizi Ouzou', nameAr: 'تيزي وزو', zone: 'north' },
  { code: 16, name: 'Alger', nameAr: 'الجزائر', zone: 'algiers' },
  { code: 17, name: 'Djelfa', nameAr: 'الجلفة', zone: 'highlands' },
  { code: 18, name: 'Jijel', nameAr: 'جيجل', zone: 'north' },
  { code: 19, name: 'Sétif', nameAr: 'سطيف', zone: 'north' },
  { code: 20, name: 'Saïda', nameAr: 'سعيدة', zone: 'highlands' },
  { code: 21, name: 'Skikda', nameAr: 'سكيكدة', zone: 'north' },
  { code: 22, name: 'Sidi Bel Abbès', nameAr: 'سيدي بلعباس', zone: 'north' },
  { code: 23, name: 'Annaba', nameAr: 'عنابة', zone: 'north' },
  { code: 24, name: 'Guelma', nameAr: 'قالمة', zone: 'north' },
  { code: 25, name: 'Constantine', nameAr: 'قسنطينة', zone: 'north' },
  { code: 26, name: 'Médéa', nameAr: 'المدية', zone: 'north' },
  { code: 27, name: 'Mostaganem', nameAr: 'مستغانم', zone: 'north' },
  { code: 28, name: "M'Sila", nameAr: 'المسيلة', zone: 'highlands' },
  { code: 29, name: 'Mascara', nameAr: 'معسكر', zone: 'north' },
  { code: 30, name: 'Ouargla', nameAr: 'ورقلة', zone: 'south' },
  { code: 31, name: 'Oran', nameAr: 'وهران', zone: 'north' },
  { code: 32, name: 'El Bayadh', nameAr: 'البيض', zone: 'south' },
  { code: 33, name: 'Illizi', nameAr: 'إليزي', zone: 'farSouth' },
  { code: 34, name: 'Bordj Bou Arréridj', nameAr: 'برج بوعريريج', zone: 'north' },
  { code: 35, name: 'Boumerdès', nameAr: 'بومرداس', zone: 'north' },
  { code: 36, name: 'El Tarf', nameAr: 'الطارف', zone: 'north' },
  { code: 37, name: 'Tindouf', nameAr: 'تندوف', zone: 'farSouth' },
  { code: 38, name: 'Tissemsilt', nameAr: 'تيسمسيلت', zone: 'highlands' },
  { code: 39, name: 'El Oued', nameAr: 'الوادي', zone: 'south' },
  { code: 40, name: 'Khenchela', nameAr: 'خنشلة', zone: 'highlands' },
  { code: 41, name: 'Souk Ahras', nameAr: 'سوق أهراس', zone: 'north' },
  { code: 42, name: 'Tipaza', nameAr: 'تيبازة', zone: 'north' },
  { code: 43, name: 'Mila', nameAr: 'ميلة', zone: 'north' },
  { code: 44, name: 'Aïn Defla', nameAr: 'عين الدفلى', zone: 'north' },
  { code: 45, name: 'Naâma', nameAr: 'النعامة', zone: 'south' },
  { code: 46, name: 'Aïn Témouchent', nameAr: 'عين تموشنت', zone: 'north' },
  { code: 47, name: 'Ghardaïa', nameAr: 'غرداية', zone: 'south' },
  { code: 48, name: 'Relizane', nameAr: 'غليزان', zone: 'north' },
  { code: 49, name: 'Timimoun', nameAr: 'تيميمون', zone: 'farSouth' },
  { code: 50, name: 'Bordj Badji Mokhtar', nameAr: 'برج باجي مختار', zone: 'farSouth' },
  { code: 51, name: 'Ouled Djellal', nameAr: 'أولاد جلال', zone: 'highlands' },
  { code: 52, name: 'Béni Abbès', nameAr: 'بني عباس', zone: 'south' },
  { code: 53, name: 'In Salah', nameAr: 'عين صالح', zone: 'farSouth' },
  { code: 54, name: 'In Guezzam', nameAr: 'عين قزام', zone: 'farSouth' },
  { code: 55, name: 'Touggourt', nameAr: 'تقرت', zone: 'south' },
  { code: 56, name: 'Djanet', nameAr: 'جانت', zone: 'farSouth' },
  { code: 57, name: "El M'Ghair", nameAr: 'المغير', zone: 'south' },
  { code: 58, name: 'El Meniaa', nameAr: 'المنيعة', zone: 'south' },
];

export function getWilaya(code: number): Wilaya | undefined {
  return ALGERIA_WILAYAS.find((w) => w.code === code);
}

/** "16 - الجزائر" in Arabic stores, "16 - Alger" otherwise. */
export function wilayaLabel(wilaya: Wilaya, language: string): string {
  const code = String(wilaya.code).padStart(2, '0');
  return `${code} - ${language === 'ar' ? wilaya.nameAr : wilaya.name}`;
}

/** Price per delivery type; null means the store does not deliver that way there. */
export interface WilayaRate {
  code: number;
  home: number | null;
  office: number | null;
}

/** Owner changes stored in the store settings, keyed by wilaya code. */
export type WilayaRateOverrides = Record<string, { home: number | null; office: number | null }>;

/** The delivery prices of a store: defaults by zone, replaced by the owner's changes. */
export function getWilayaRates(overrides: WilayaRateOverrides = {}): WilayaRate[] {
  return ALGERIA_WILAYAS.map((wilaya) => {
    const own = overrides[String(wilaya.code)];
    const fallback = DEFAULT_WILAYA_PRICES[wilaya.zone];
    return {
      code: wilaya.code,
      home: own ? own.home : fallback.home,
      office: own ? own.office : fallback.office,
    };
  });
}
