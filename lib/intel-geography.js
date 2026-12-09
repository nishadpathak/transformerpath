'use strict';

// Public editorial geographies. This does not change the internal five-bucket
// schema in data/intel.json or infer a project's location from a publisher URL.
const GROUPS = {
  GCC: ['Bahrain', 'Kuwait', 'Oman', 'Qatar', 'Saudi Arabia', 'United Arab Emirates'],
  'Middle East & West Asia': ['Iraq', 'Iran', 'Israel', 'Jordan', 'Lebanon', 'Palestine', 'Syria', 'Türkiye', 'Yemen'],
  'South Asia': ['Afghanistan', 'Bangladesh', 'Bhutan', 'India', 'Maldives', 'Nepal', 'Pakistan', 'Sri Lanka'],
  'East Asia': ['China', 'Hong Kong', 'Japan', 'Mongolia', 'South Korea', 'Taiwan'],
  'Southeast Asia': ['Brunei', 'Cambodia', 'Indonesia', 'Laos', 'Malaysia', 'Myanmar', 'Philippines', 'Singapore', 'Thailand', 'Timor-Leste', 'Vietnam'],
  'Central Asia': ['Kazakhstan', 'Kyrgyzstan', 'Tajikistan', 'Turkmenistan', 'Uzbekistan'],
  // Island country and area names follow UN M49 (overview); TP group labels are editorial.
  Oceania: ['American Samoa', 'Australia', 'Cook Islands', 'Fiji', 'French Polynesia', 'Guam', 'Kiribati', 'Marshall Islands', 'Micronesia', 'Nauru', 'New Caledonia', 'New Zealand', 'Niue', 'Northern Mariana Islands', 'Palau', 'Papua New Guinea', 'Samoa', 'Solomon Islands', 'Tokelau', 'Tonga', 'Tuvalu', 'Vanuatu', 'Wallis and Futuna'],
  'North America': ['Canada', 'United States'],
  'Latin America & the Caribbean': ['Anguilla', 'Antigua and Barbuda', 'Argentina', 'Aruba', 'Bahamas', 'Barbados', 'Bolivia', 'Brazil', 'British Virgin Islands', 'Cayman Islands', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Curaçao', 'Dominica', 'Dominican Republic', 'Ecuador', 'El Salvador', 'Grenada', 'Guadeloupe', 'Guatemala', 'Guyana', 'Haiti', 'Honduras', 'Jamaica', 'Martinique', 'Mexico', 'Montserrat', 'Nicaragua', 'Panama', 'Paraguay', 'Peru', 'Puerto Rico', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Sint Maarten', 'Suriname', 'Trinidad and Tobago', 'Turks and Caicos Islands', 'United States Virgin Islands', 'Uruguay', 'Venezuela'],
  Europe: ['Austria', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Kosovo', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Montenegro', 'Netherlands', 'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine', 'United Kingdom'],
  Africa: ['Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Cabo Verde', 'Cameroon', 'Chad', 'Comoros', "Côte d’Ivoire", 'DR Congo', 'Djibouti', 'Egypt', 'Ethiopia', 'Gabon', 'Ghana', 'Guinea', 'Kenya', 'Libya', 'Madagascar', 'Malawi', 'Mali', 'Mauritania', 'Mauritius', 'Mayotte', 'Morocco', 'Mozambique', 'Namibia', 'Niger', 'Nigeria', 'Réunion', 'Rwanda', 'São Tomé and Príncipe', 'Senegal', 'Seychelles', 'South Africa', 'Sudan', 'Tanzania', 'Togo', 'Tunisia', 'Uganda', 'Zambia', 'Zimbabwe']
};
const KEY_REGION = {
  GCC: 'GCC', India: 'South Asia', Europe: 'Europe', USA: 'North America',
  China: 'East Asia', AsiaPac: 'Asia-Pacific', LatAm: 'Latin America & the Caribbean',
  Africa: 'Africa', RoW: 'Region not stated', Global: 'Global'
};
const COUNTRY = new Map(Object.entries(GROUPS).flatMap(([region, countries]) =>
  countries.map(name => [name.toLowerCase(), { name, region }])));
COUNTRY.set('russia', { name: 'Russia', region: 'Cross-regional' });
for (const [alias, name] of Object.entries({
  UAE: 'United Arab Emirates', USA: 'United States', UK: 'United Kingdom',
  Turkey: 'Türkiye', 'Czech Republic': 'Czechia', 'Bosnia & Herzegovina': 'Bosnia and Herzegovina',
  'Trinidad & Tobago': 'Trinidad and Tobago', 'Cape Verde': 'Cabo Verde',
  'Sao Tome and Principe': 'São Tomé and Príncipe', Reunion: 'Réunion',
  'Federated States of Micronesia': 'Micronesia',
  "Côte d'Ivoire": 'Côte d’Ivoire'
})) COUNTRY.set(alias.toLowerCase(), COUNTRY.get(name.toLowerCase()));

function countryOf(text) {
  return COUNTRY.get(String(text || '').trim().toLowerCase());
}

function intelGeography(item, regionKey, source) {
  item = item || {};
  source = source || {};
  // An explicit editorial region may describe a genuinely cross-border story.
  // Country inference is limited to a literal country prefix in the headline.
  const candidate = String(item.title || '').split(/[:：]/, 1)[0];
  const country = countryOf(item.country) || countryOf(source.country) || countryOf(candidate);
  const region = item.editorial_region || source.editorial_region ||
    (country && country.region) ||
    KEY_REGION[source.region || regionKey] || 'Region not stated';
  return { region, country: country ? country.name : '' };
}

module.exports = { intelGeography, KEY_REGION };
