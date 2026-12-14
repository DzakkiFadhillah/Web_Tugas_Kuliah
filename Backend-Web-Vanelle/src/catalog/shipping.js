import { countries } from './countries.js';
const regionalEstimates = { Asia: { regular: 18, express: 32 }, Europe: { regular: 32, express: 54 }, Americas: { regular: 30, express: 52 }, Africa: { regular: 35, express: 58 }, Oceania: { regular: 25, express: 43 }, Other: { regular: 35, express: 58 } };
const originalEstimates = { Indonesia: { regular: 5, express: 12 }, Singapore: { regular: 12, express: 22 }, Australia: { regular: 23, express: 40 }, 'United States': { regular: 28, express: 48 }, Germany: { regular: 32, express: 54 } };
export const shippingRates = Object.fromEntries(countries.map(country => [country.name, originalEstimates[country.name] ?? regionalEstimates[country.region] ?? regionalEstimates.Other]));
export const countryNames = countries.map(country => country.name);
export const validShippingCountry = name => Object.hasOwn(shippingRates, name);
