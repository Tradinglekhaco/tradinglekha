export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

export function getCountryFlag(code?: string | null): string {
  if (!code || typeof code !== "string") return "";
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "";
  const first = 0x1f1e6 + (clean.charCodeAt(0) - 65);
  const second = 0x1f1e6 + (clean.charCodeAt(1) - 65);
  return String.fromCodePoint(first, second);
}

const RAW_COUNTRIES: Array<{ code: string; name: string }> = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SG", name: "Singapore" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "AF", name: "Afghanistan" },
  { code: "AR", name: "Argentina" },
  { code: "AT", name: "Austria" },
  { code: "BD", name: "Bangladesh" },
  { code: "BE", name: "Belgium" },
  { code: "BR", name: "Brazil" },
  { code: "CH", name: "Switzerland" },
  { code: "CL", name: "Chile" },
  { code: "CN", name: "China" },
  { code: "CO", name: "Colombia" },
  { code: "CZ", name: "Czechia" },
  { code: "DK", name: "Denmark" },
  { code: "EG", name: "Egypt" },
  { code: "ES", name: "Spain" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "GH", name: "Ghana" },
  { code: "GR", name: "Greece" },
  { code: "HK", name: "Hong Kong" },
  { code: "ID", name: "Indonesia" },
  { code: "IE", name: "Ireland" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "KE", name: "Kenya" },
  { code: "KR", name: "South Korea" },
  { code: "KW", name: "Kuwait" },
  { code: "LK", name: "Sri Lanka" },
  { code: "MX", name: "Mexico" },
  { code: "MY", name: "Malaysia" },
  { code: "NG", name: "Nigeria" },
  { code: "NL", name: "Netherlands" },
  { code: "NO", name: "Norway" },
  { code: "NP", name: "Nepal" },
  { code: "NZ", name: "New Zealand" },
  { code: "OM", name: "Oman" },
  { code: "PH", name: "Philippines" },
  { code: "PK", name: "Pakistan" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "QA", name: "Qatar" },
  { code: "RO", name: "Romania" },
  { code: "RU", name: "Russia" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "SE", name: "Sweden" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Turkey" },
  { code: "TW", name: "Taiwan" },
  { code: "UA", name: "Ukraine" },
  { code: "VN", name: "Vietnam" },
  { code: "ZA", name: "South Africa" },
];

export const COUNTRIES: CountryOption[] = RAW_COUNTRIES.map((c) => ({
  code: c.code,
  name: c.name,
  flag: getCountryFlag(c.code),
}));

export function findCountryByCode(code?: string | null): CountryOption | null {
  if (!code || typeof code !== "string") return null;
  const clean = code.trim().toUpperCase();
  const match = COUNTRIES.find((c) => c.code === clean);
  if (match) return match;
  if (/^[A-Z]{2}$/.test(clean)) {
    return { code: clean, name: clean, flag: getCountryFlag(clean) };
  }
  return null;
}

export function extractUserCountry(user: any): CountryOption | null {
  if (!user || typeof user !== "object") return null;
  const cfg =
    user.publicProfileConfig && typeof user.publicProfileConfig === "object"
      ? user.publicProfileConfig
      : null;
  const rawCode = user.countryCode || cfg?.countryCode;
  if (!rawCode || typeof rawCode !== "string") return null;
  const cleanCode = rawCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cleanCode)) return null;
  const found = findCountryByCode(cleanCode);
  const name =
    (typeof user.countryName === "string" && user.countryName.trim()) ||
    (typeof cfg?.countryName === "string" && cfg.countryName.trim()) ||
    found?.name ||
    cleanCode;
  return {
    code: cleanCode,
    name,
    flag: getCountryFlag(cleanCode),
  };
}
