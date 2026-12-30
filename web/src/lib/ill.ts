// What official health pages say about falling ill after a meal or a drink. The same for every country.
// Never a dose, never a diagnosis, and the signs of danger always come first.
const NATHNAC = "https://travelhealthpro.org.uk/factsheets/travellers-diarrhoea";
const NHS = "https://www.nhs.uk/symptoms/diarrhoea-and-vomiting/";
const ANAPHYLAXIS = "https://www.nhs.uk/conditions/anaphylaxis/";
const METHANOL = "https://travelaware.campaign.gov.uk/spiking-and-methanol-poisoning/";
export const CHECKED = "2026-12-30";

export interface Advice { text: string; from: string; url: string }

/** Call for help at once. */
export const DANGER: Advice[] = [
  { text: "After food, a medicine or a sting: a swollen mouth, throat or tongue, hard breathing, or feeling faint. This can be a dangerous allergic reaction. Use an adrenaline auto-injector if you have one, call for an ambulance, lie down, and do not stand up or walk.", from: "NHS", url: ANAPHYLAXIS },
  { text: "After alcohol: a hangover that feels worse than it should, blurred sight, trouble with bright light, or fast breathing. Signs can start 12 to 48 hours later. This can be methanol, a poison. Go to a hospital. Do not try to sleep it off.", from: "UK Travel Aware", url: METHANOL },
  { text: "With diarrhoea: a fever of 38°C or more, blood or slime in the stool, confusion, very strong belly pain, yellow skin or a rash. Get medical care at once.", from: "TravelHealthPro", url: NATHNAC },
];

export const CARE: Advice[] = [
  { text: "Drink a lot, in small sips if you feel sick. Losing water is the main danger, above all for babies, small children, older people and pregnant women.", from: "NHS", url: NHS },
  { text: "Ask a pharmacy for oral rehydration salts, often called ORS. Mix them with safe water, as the packet says.", from: "TravelHealthPro", url: NATHNAC },
  { text: "See a doctor if you are not better within three days, or if you cannot keep any drink down.", from: "TravelHealthPro and NHS", url: NATHNAC },
  { text: "Medicine that stops diarrhoea is not for children under 12, and not for anyone with blood in the stool, strong belly pain or a fever, unless a doctor says so.", from: "NHS", url: "https://www.nhs.uk/medicines/loperamide/" },
  { text: "Do not buy antibiotics on your own. Most cases pass without them, and taking them can leave bacteria in your body that medicines no longer kill.", from: "TravelHealthPro", url: NATHNAC },
];

export const BEFORE: Advice[] = [
  { text: "Where tap water is not safe, do not brush your teeth with it either, and leave out ice. Good choices are food that is freshly cooked and very hot, and fruit you peel yourself.", from: "TravelHealthPro", url: "https://travelhealthpro.org.uk/factsheets/food-and-water-hygiene" },
  { text: "With a dangerous allergy, carry two auto-injectors at all times. Do not count on buying one there.", from: "NHS", url: ANAPHYLAXIS },
  { text: "Carry a card in the local language that names your allergy. A cook may not think of fish sauce, shrimp paste or nuts in a sauce, so ask about them.", from: "Allergy UK", url: "https://anaphylaxis.org.uk/travelling-this-easter-the-allergy-checklist/" },
  { text: "Keep medicines in their own packs, with a copy of the prescription and a letter from your doctor. Ask the embassy first: a normal medicine at home can be illegal in another country.", from: "TravelHealthPro", url: "https://travelhealthpro.org.uk/factsheets/medicines-and-travel" },
  { text: "Leave out free cocktails, drinks from bottles without a label, homemade spirits and very cheap brand names.", from: "UK Travel Aware", url: METHANOL },
];
