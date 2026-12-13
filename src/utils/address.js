export const DEFAULT_COUNTRY = 'Canada'

export const COUNTRIES = [
  'Canada',
  'United States',
  'United Kingdom',
  'Australia',
  'Austria',
  'Belgium',
  'Brazil',
  'China',
  'Denmark',
  'Finland',
  'France',
  'Germany',
  'India',
  'Ireland',
  'Italy',
  'Japan',
  'Mexico',
  'Netherlands',
  'New Zealand',
  'Norway',
  'Poland',
  'Portugal',
  'Singapore',
  'South Korea',
  'Spain',
  'Sweden',
  'Switzerland',
]

export function getAddressFieldLabels(country = DEFAULT_COUNTRY) {
  if (country === 'Canada') {
    return {
      cityPlaceholder: 'Toronto',
      regionLabel: 'Province',
      regionPlaceholder: 'ON',
      regionRequired: true,
      postalLabel: 'Postal Code',
      postalPlaceholder: 'M5V 2T6',
    }
  }

  if (country === 'United States') {
    return {
      cityPlaceholder: 'New York',
      regionLabel: 'State',
      regionPlaceholder: 'NY',
      regionRequired: true,
      postalLabel: 'ZIP Code',
      postalPlaceholder: '10001',
    }
  }

  return {
    cityPlaceholder: 'City',
    regionLabel: 'State / Province / Region',
    regionPlaceholder: 'Optional',
    regionRequired: false,
    postalLabel: 'Postal / ZIP Code',
    postalPlaceholder: 'Postal Code',
  }
}

export function formatAddressCityLine(addr) {
  const regionAndPostal = [addr?.state, addr?.zip].filter(Boolean).join(' ')
  return [addr?.city, regionAndPostal].filter(Boolean).join(', ')
}

export function formatShippingAddress(form) {
  const regionAndPostal = [form?.state, form?.zip].filter(Boolean).join(' ')
  return [
    form?.fullName,
    form?.street,
    form?.city,
    regionAndPostal,
    form?.country || DEFAULT_COUNTRY,
  ]
    .filter(Boolean)
    .join(', ')
}
