export type ProfileTier = 'basic' | 'pro' | 'premium';

export interface UserProfileAccount {
  id: string; // 'profile_1', 'profile_2', 'profile_3'
  name: string; // User customizable: e.g. "Primary Account", "Binary", "Forex", "Crypto"
  slotNumber: 1 | 2 | 3;
  requiredTier: ProfileTier;
  shortName?: string;
  marketType?: string;
  currency?: 'INR' | 'USD';
  startingCapital?: number;
  broker?: string;
}

export type AccountOption = {
  id: string;
  name: string;
  shortName?: string;
  type?: string;
  currency?: 'INR' | 'USD';
  startingCapital?: number;
  broker?: string;
  requiredTier?: ProfileTier;
  isConsolidated?: boolean;
};

export const DEFAULT_USER_PROFILES: UserProfileAccount[] = [
  {
    id: 'profile_1',
    name: 'Primary Account',
    shortName: 'Account 1',
    marketType: 'Primary',
    currency: 'INR',
    startingCapital: 100000,
    slotNumber: 1,
    requiredTier: 'basic',
  },
  {
    id: 'profile_2',
    name: 'Secondary Account',
    shortName: 'Account 2',
    marketType: 'Secondary',
    currency: 'USD',
    startingCapital: 2000,
    slotNumber: 2,
    requiredTier: 'pro',
  },
  {
    id: 'profile_3',
    name: 'Additional Account',
    shortName: 'Account 3',
    marketType: 'Additional',
    currency: 'USD',
    startingCapital: 5000,
    slotNumber: 3,
    requiredTier: 'premium',
  },
];

export const AVAILABLE_ACCOUNTS: AccountOption[] = [
  { id: 'profile_1', name: 'Primary Account', shortName: 'Account 1', type: 'Primary', requiredTier: 'basic' },
  { id: 'profile_2', name: 'Secondary Account', shortName: 'Account 2', type: 'Secondary', requiredTier: 'pro' },
  { id: 'profile_3', name: 'Additional Account', shortName: 'Account 3', type: 'Additional', requiredTier: 'premium' },
  { id: 'consolidated', name: 'Consolidated View', shortName: 'All Accounts', type: 'Combined', isConsolidated: true, requiredTier: 'premium' },
];

export function getTradeAccountCategory(trade: any): string {
  if (!trade) return 'profile_1';

  // 1. Direct accountCategory field on trade (from API / optimistic state)
  if (trade.accountCategory) {
    const c = String(trade.accountCategory).toLowerCase();
    if (c === 'profile_2' || c === 'secondary' || c === 'binary') return 'profile_2';
    if (c === 'profile_3' || c === 'additional' || c === 'other') return 'profile_3';
    if (c === 'profile_1' || c === 'main') return 'profile_1';
  }

  // 2. Metadata checks (accountCategory, accountId, optionType)
  const meta = trade.tradeMetadata && typeof trade.tradeMetadata === 'object' ? trade.tradeMetadata : null;
  if (meta?.accountCategory) {
    const c = String(meta.accountCategory).toLowerCase();
    if (c === 'profile_2' || c === 'secondary' || c === 'binary') return 'profile_2';
    if (c === 'profile_3' || c === 'additional' || c === 'other') return 'profile_3';
    if (c === 'profile_1' || c === 'main') return 'profile_1';
  }
  if (meta?.accountId) {
    const a = String(meta.accountId).toLowerCase();
    if (a === 'profile_2' || a === 'secondary' || a === 'binary') return 'profile_2';
    if (a === 'profile_3' || a === 'additional' || a === 'other') return 'profile_3';
    if (a === 'profile_1' || a === 'main') return 'profile_1';
  }

  // 3. String trade.accountId (before resolving DB UUID)
  if (trade.accountId) {
    const a = String(trade.accountId).toLowerCase();
    if (a === 'profile_2' || a === 'secondary' || a === 'binary') return 'profile_2';
    if (a === 'profile_3' || a === 'additional' || a === 'other') return 'profile_3';
    if (a === 'profile_1' || a === 'main') return 'profile_1';
  }

  // 4. Asset class or Binary indicators
  if (trade.assetClass === 'Binary' || meta?.optionType) return 'profile_2';

  // 5. Account relation indicators from DB
  if (trade.account && typeof trade.account === 'object') {
    const accName = String(trade.account.name || '').toLowerCase();
    if (accName.includes('binary') || accName.includes('secondary')) return 'profile_2';
    if (accName.includes('gold') || accName.includes('additional') || accName.includes('commodity')) return 'profile_3';
  }

  return 'profile_1';
}

export function filterTradesByAccount(trades: any[], activeAccountId: string): any[] {
  if (!activeAccountId || activeAccountId === 'all' || activeAccountId === 'consolidated') {
    return trades;
  }
  return trades.filter((t) => {
    const cat = getTradeAccountCategory(t);
    if (cat === activeAccountId) return true;
    if (activeAccountId === 'profile_1' && (cat === 'profile_1' || cat === 'main')) return true;
    if (activeAccountId === 'profile_2' && (cat === 'profile_2' || cat === 'secondary' || cat === 'binary')) return true;
    if (activeAccountId === 'profile_3' && (cat === 'profile_3' || cat === 'additional' || cat === 'other')) return true;
    if (activeAccountId === 'binary' && (cat === 'profile_2' || cat === 'binary' || t.assetClass === 'Binary')) return true;
    if (t.accountId === activeAccountId) return true;
    return false;
  });
}

export function getUserProfiles(): UserProfileAccount[] {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILES;
  try {
    const raw = localStorage.getItem('tradinglekha_user_profiles');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 1) {
        return DEFAULT_USER_PROFILES.map((def, idx) => {
          const match = parsed[idx] || parsed.find((p: any) => p.slotNumber === def.slotNumber || p.id === def.id);
          return {
            ...def,
            name: match?.name || def.name,
            shortName: match?.shortName || def.shortName,
            currency: match?.currency || def.currency,
          };
        });
      }
    }
  } catch {
    // fallback
  }
  return DEFAULT_USER_PROFILES;
}

export async function renameAccount(slotNumber: 1 | 2 | 3, newName: string): Promise<boolean> {
  const trimmed = newName.trim();
  if (!trimmed) return false;

  const current = getUserProfiles();
  const updated = current.map((p) => {
    if (p.slotNumber === slotNumber) {
      return { ...p, name: trimmed, shortName: trimmed };
    }
    return p;
  });

  if (typeof window !== 'undefined') {
    localStorage.setItem('tradinglekha_user_profiles', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('accountProfilesUpdated', { detail: updated }));
    window.dispatchEvent(new CustomEvent('accountChanged', { detail: updated.find(p => p.slotNumber === slotNumber) }));
  }

  // Persist directly to PostgreSQL database
  try {
    const res = await fetch('/api/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot: slotNumber, name: trimmed }),
    });
    return res.ok;
  } catch (err) {
    console.error('Failed to persist account rename to database:', err);
    return false;
  }
}

export function saveUserProfiles(profiles: UserProfileAccount[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('tradinglekha_user_profiles', JSON.stringify(profiles));
    window.dispatchEvent(new CustomEvent('accountProfilesUpdated', { detail: profiles }));
  } catch (err) {
    console.error('Failed to save user profiles', err);
  }
}

export function getAccountName(accountId: string): string {
  const profiles = getUserProfiles();
  if (accountId === 'all' || accountId === 'consolidated') {
    return 'Consolidated View';
  }
  const found = profiles.find((p) => p.id === accountId);
  return found ? found.name : 'Primary Account';
}
