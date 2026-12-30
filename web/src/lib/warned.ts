// Regions and towns that a line of the UK travel advice in care.json touches, in countries where the advice covers only parts.
// Read by hand on 2026-12-30 and kept wide on purpose: a region counts when any part of it is named or lies in a border strip.
// Go through this list again each time care.json changes. A test stops when a country with such advice is missing here.
import type { Care } from "./data";
import { mentions, plain, type Place } from "./places";

export const TOUCHED: Record<string, string[]> = {
  ARM: ["Tavush", "Gegharkunik", "Syunik", "Vayots Dzor"],
  AZE: ["Kalbajar", "Lachin", "Qubadli", "Zangilan", "Jabrayil", "Fuzuli", "Khojavend", "Shusha", "Khojaly", "Xankandi", "Agdam", "Tartar", "Qazax", "Agstafa", "Tovuz", "Gadabay", "Daskasan", "Goygol"],
  BGD: ["Rangamati", "Khagrachari", "Khagrachhari", "Bandarban"],
  GEO: ["Abkhazia", "Shida Kartli", "Zugdidi"],
  IND: ["Jammu and Kashmir", "Manipur", "Firozpur", "Ferozepur", "Fazilka", "Ganganagar", "Sri Ganganagar"],
  ISR: ["Northern District"],
  JOR: ["Ar Ramtha", "Mafraq"],
  KHM: ["Banteay Meanchey", "Otar Meanchey", "Preah Vihear", "Pailin", "Battambang", "Pursat", "Koh Kong", "Siem Reap"],
  LAO: ["Xaisomboun"],
  LBN: ["Akkar", "Baalbek-Hermel", "Beirut", "Bekaa", "Mount Lebanon", "Nabatieh", "South Governorate", "Tripoli"],
  MMR: ["Ayeyarwady", "Bago", "Chin", "Kachin", "Kayah", "Kayin", "Magway", "Mandalay", "Mon", "Rakhine", "Sagaing", "Shan", "Tanintharyi"],
  MYS: ["Semporna"],
  PAK: ["Azad Kashmir", "Balochistan", "Gilgit-Baltistan", "Khyber Pakhtunkhwa", "Sukkur", "Larkana", "Nawabshah", "Jacobabad", "Shikarpur", "Dadu", "Garhi Khairo", "Khairpur Mir's", "Moro", "Shahdad Kot",
    "Ghotki", "Pano Aqil", "Dokri", "Daur", "Dera Ghazi Khan", "Dajal", "Jampur", "Taunsa", "Kasur", "Narowal", "Shakargarh", "Raja Jang", "Sialkot"],
  PHL: ["Autonomous Region in Muslim Mindanao", "Caraga", "Davao", "Northern Mindanao", "Soccsksargen", "Zamboanga Peninsula", "Mindanao"],
  PSE: ["Gaza Strip", "West Bank"],
  THA: ["Pattani", "Yala", "Narathiwat", "Songkhla", "Sa Kaeo", "Buriram", "Surin", "Si Sa Ket", "Ubon Ratchathani", "Trat", "Chanthaburi"],
  TUR: ["Hatay", "Kilis", "Gaziantep", "Sanliurfa", "Mardin", "Sirnak"],
};
/** Named in a line, but only as an exception or as part of another name, such as the Yangon-Mandalay Expressway. */
const NOT_MEANT: Record<string, string[]> = { MMR: ["Yangon"], BGD: ["Chittagong"], PHL: ["Camiguin", "Dinagat", "Siargao", "General Luna"] };

const has = (list: string[] | undefined, name: string | undefined) => !!name && !!list?.some((n) => plain(n) === plain(name));

/** True when a line of the advice may cover the place. It is a reason to read the advice, not an answer. */
export function touched(place: Place, lines: Care["countries"][string]["stay_out"]): boolean {
  if (has(NOT_MEANT[place.iso3], place.name)) return false;
  return has(TOUCHED[place.iso3], place.name) || has(TOUCHED[place.iso3], place.region) || mentions([place.name, ...place.other], lines, (l) => l.where).length > 0;
}
