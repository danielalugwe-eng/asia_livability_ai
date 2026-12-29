// Plain names for the indicator codes, in the order of INDICATORS in src/livability/build.py.
import type { Core } from "./data";
import type { Pillar } from "./score";

export const INDICATORS: Record<string, { pillar: Pillar | null; name: string }> = {
  "SP.DYN.LE00.IN": { pillar: "health", name: "Life expectancy" },
  "SP.DYN.IMRT.IN": { pillar: "health", name: "Infant mortality" },
  "SH.XPD.CHEX.PC.CD": { pillar: "health", name: "Health spending" },
  "SH.MED.BEDS.ZS": { pillar: "health", name: "Hospital beds" },
  SH_UHC_SCI: { pillar: "health", name: "Health coverage" },
  "NY.GDP.PCAP.PP.KD": { pillar: "economy", name: "GDP per person" },
  "UNDP.GNIPC": { pillar: "economy", name: "Income per person" },
  "SL.UEM.TOTL.ZS": { pillar: "economy", name: "Unemployment" },
  "UNDP.MYS": { pillar: "education", name: "Mean years of schooling" },
  "UNDP.EYS": { pillar: "education", name: "Expected years of schooling" },
  "SE.XPD.TOTL.GD.ZS": { pillar: "education", name: "Education spending" },
  "EN.ATM.PM25.MC.M3": { pillar: "environment", name: "Air pollution" },
  "EN.GHG.CO2.PC.CE.AR5": { pillar: "environment", name: "CO2 emissions" },
  "EG.ELC.ACCS.ZS": { pillar: "safety_infra", name: "Access to electricity" },
  "IT.NET.USER.ZS": { pillar: "safety_infra", name: "Internet users" },
  "VC.IHR.PSRC.P5": { pillar: "safety_infra", name: "Homicide rate" },
  "UNDP.HDI": { pillar: null, name: "Human Development Index" },
  "SP.POP.TOTL": { pillar: null, name: "Population" },
  "PA.NUS.GDP.PLI": { pillar: null, name: "Price level" },
};

/** The newest published figure for each scored indicator. Filled-in years do not count. */
export function newestFigures(core: Core, iso3: string) {
  const mine = core.indicators.filter((r) => r.iso3 === iso3 && r.status === "real" && r.value !== null);
  return Object.entries(INDICATORS)
    .filter(([, { pillar }]) => pillar)
    .map(([code, { pillar, name }]) => {
      const rows = mine.filter((r) => r.indicator === code).sort((a, b) => a.year - b.year);
      return { code, name, pillar: pillar!, newest: rows.at(-1), first: rows[0]?.year,
        expired: core.quality.omitted.find((o) => o.iso3 === iso3 && o.indicator === code)?.last_year };
    });
}
