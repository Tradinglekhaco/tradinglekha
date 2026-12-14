export type ProfileTier = 'basic' | 'pro' | 'premium';

export interface UserProfileAccount {
  id: string; // 'profile_1', 'profile_2', 'profile_3'
  name: string; // User customizable: e.g. "Main Account", "Binary Account", "The Additional Only"
  slotNumber: 1 | 2 | 3;
  requiredTier: ProfileTier;
  tier?: ProfileTier;
  isReadOnly?: boolean;
  shortName?: string;
  marketType?: string;
  currency?: 'INR' | 'USD';
  startingCapital?: number;
  broker?: string;
  canRename?: boolean;
  daysRemaining?: number;
  lastRenamedAt?: string | null;
  nextAllowedDate?: string | null;
}

export function getAccountLimitForTier(tier?: string | null): number {
  const normalized = String(tier || 'basic').toLowerCase().trim();
  if (normalized === 'premium') return 3;
  if (normalized === 'pro') return 2;
  return 1;
}

export function getSlotNumberForAccountId(accountId?: string | null): 1 | 2 | 3 {
  const raw = String(accountId || 'profile_1').toLowerCase().trim();
  if (raw === 'profile_2' || raw === 'secondary') return 2;
  if (raw === 'profile_3' || raw === 'additional' || raw === 'other') return 3;
  return 1;
}

export function isAccountReadOnlyForTier(accountId?: string | null, tier?: string | null): boolean {
  const slot = getSlotNumberForAccountId(accountId);
  return slot > getAccountLimitForTier(tier);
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
    tier: 'basic',
    canRename: true,
    daysRemaining: 0,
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
    tier: 'pro',
    canRename: true,
    daysRemaining: 0,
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
    tier: 'premium',
    canRename: true,
    daysRemaining: 0,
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
    if (c === 'profile_2' || c === 'secondary') return 'profile_2';
    if (c === 'profile_3' || c === 'additional' || c === 'other') return 'profile_3';
    if (c === 'profile_1' || c === 'main' || c === 'primary') return 'profile_1';
  }

  // 2. Metadata checks (accountCategory, accountId)
  const meta = trade.tradeMetadata && typeof trade.tradeMetadata === 'object' ? trade.tradeMetadata : null;
  if (meta?.accountCategory) {
    const c = String(meta.accountCategory).toLowerCase();
    if (c === 'profile_2' || c === 'secondary') return 'profile_2';
    if (c === 'profile_3' || c === 'additional' || c === 'other') return 'profile_3';
    if (c === 'profile_1' || c === 'main' || c === 'primary') return 'profile_1';
  }
  if (meta?.accountId) {
    const a = String(meta.accountId).toLowerCase();
    if (a === 'profile_2' || a === 'secondary') return 'profile_2';
    if (a === 'profile_3' || a === 'additional' || a === 'other') return 'profile_3';
    if (a === 'profile_1' || a === 'main' || a === 'primary') return 'profile_1';
  }

  // 3. String trade.accountId (before resolving DB UUID)
  if (trade.accountId) {
    const a = String(trade.accountId).toLowerCase();
    if (a === 'profile_2' || a === 'secondary') return 'profile_2';
    if (a === 'profile_3' || a === 'additional' || a === 'other') return 'profile_3';
    if (a === 'profile_1' || a === 'main' || a === 'primary') return 'profile_1';
  }

  // 4. Account relation indicators from DB
  if (trade.account && typeof trade.account === 'object') {
    const accName = String(trade.account.name || '').toLowerCase();
    if (accName.includes('secondary')) return 'profile_2';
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
    if (activeAccountId === 'profile_1' && (cat === 'profile_1' || cat === 'main' || cat === 'primary' || !cat)) return true;
    if (activeAccountId === 'profile_2' && (cat === 'profile_2' || cat === 'secondary')) return true;
    if (activeAccountId === 'profile_3' && (cat === 'profile_3' || cat === 'additional' || cat === 'other')) return true;
    if (t.accountId === activeAccountId) return true;
    return false;
  });
}

let isSyncing = false;
let hasAttemptedEmptyCacheSync = false;
let lastAuthFailureAt = 0;
let lastFailedSyncAt = 0;
const PROFILES_SYNC_TTL_MS = 2 * 60 * 1000;
const PROFILES_UNAUTH_COOLDOWN_MS = 60 * 1000;
const PROFILES_SYNC_TS_KEY = 'tradinglekha_profiles_synced_at';

function readStoredProfiles(): { profiles: UserProfileAccount[]; fromCache: boolean } {
  if (typeof window === 'undefined') {
    return { profiles: DEFAULT_USER_PROFILES, fromCache: true };
  }

  let tierLimit = 1;
  const storedTier = localStorage.getItem('tradinglekha_tier');
  if (storedTier === 'premium' || (typeof document !== 'undefined' && document.cookie.includes('mock_tier=premium'))) {
    tierLimit = 3;
  } else if (storedTier === 'pro' || (typeof document !== 'undefined' && (document.cookie.includes('mock_pro=true') || document.cookie.includes('mock_tier=pro')))) {
    tierLimit = 2;
  }

  try {
    const raw = localStorage.getItem('tradinglekha_user_profiles');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 1) {
        const baseProfiles = DEFAULT_USER_PROFILES.slice(0, Math.max(tierLimit, parsed.length));
        const profiles = baseProfiles.map((def, idx) => {
          const match = parsed.find((p: any) => p.slotNumber === def.slotNumber || p.id === def.id) || parsed[idx];
          const isReadOnly = typeof match?.isReadOnly === 'boolean' ? match.isReadOnly : def.slotNumber > tierLimit;
          return {
            ...def,
            name: match?.name || def.name,
            shortName: match?.shortName || match?.name || def.shortName,
            currency: match?.currency || def.currency,
            isReadOnly,
            canRename: isReadOnly ? false : (match?.canRename ?? true),
            daysRemaining: match?.daysRemaining ?? 0,
            lastRenamedAt: match?.lastRenamedAt ?? null,
            nextAllowedDate: match?.nextAllowedDate ?? null,
          };
        });
        return { profiles, fromCache: parsed.length >= tierLimit };
      }
    }
  } catch {
    // fallback
  }

  return { profiles: DEFAULT_USER_PROFILES.slice(0, tierLimit), fromCache: false };
}

export function invalidateProfilesCache(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PROFILES_SYNC_TS_KEY);
  } catch {}
}

export async function syncUserProfilesFromApi(force = false): Promise<UserProfileAccount[]> {
  if (typeof window === 'undefined' || isSyncing) return readStoredProfiles().profiles;
  const stored = readStoredProfiles();
  if (!force && stored.fromCache) {
    if (lastAuthFailureAt && Date.now() - lastAuthFailureAt < PROFILES_UNAUTH_COOLDOWN_MS) {
      return stored.profiles;
    }
    if (lastFailedSyncAt && Date.now() - lastFailedSyncAt < 15_000) {
      return stored.profiles;
    }
    try {
      const lastSynced = Number(localStorage.getItem(PROFILES_SYNC_TS_KEY) || '0');
      if (lastSynced && Date.now() - lastSynced < PROFILES_SYNC_TTL_MS && localStorage.getItem('tradinglekha_user_profiles')) {
        return stored.profiles;
      }
    } catch {}
  }
  isSyncing = true;
  try {
    const res = await fetch('/api/accounts', { cache: 'no-store' });
    if (res.status === 401 || res.status === 403) {
      lastAuthFailureAt = Date.now();
      return readStoredProfiles().profiles;
    }
    if (!res.ok) {
      lastFailedSyncAt = Date.now();
      return readStoredProfiles().profiles;
    }
    const data = await res.json();
    if (data.success && Array.isArray(data.accounts)) {
      lastAuthFailureAt = 0;
      lastFailedSyncAt = 0;
      const allowedCount = data.tierLimit || 1;
      const totalCount = Math.max(allowedCount, data.accounts.length);
      const current = DEFAULT_USER_PROFILES.slice(0, totalCount);
      const updated = current.map((def, idx) => {
        const dbAcc = data.accounts[idx];
        if (!dbAcc) return { ...def, isReadOnly: def.slotNumber > allowedCount };
        const isReadOnly = typeof dbAcc.isReadOnly === 'boolean' ? dbAcc.isReadOnly : def.slotNumber > allowedCount;
        return {
          ...def,
          name: dbAcc.name || def.name,
          shortName: dbAcc.name || def.shortName,
          currency: dbAcc.currency || def.currency,
          isReadOnly,
          canRename: isReadOnly ? false : (dbAcc.canRename ?? true),
          daysRemaining: dbAcc.daysRemaining ?? 0,
          lastRenamedAt: dbAcc.lastRenamedAt ?? null,
          nextAllowedDate: dbAcc.nextAllowedDate ?? null,
        };
      });
      saveUserProfiles(updated);
      try {
        localStorage.setItem(PROFILES_SYNC_TS_KEY, String(Date.now()));
      } catch {}
      return updated;
    }
  } catch (err) {
    lastFailedSyncAt = Date.now();
    console.error('Failed to sync accounts from API:', err);
  } finally {
    isSyncing = false;
  }
  return readStoredProfiles().profiles;
}

export function getUserProfiles(): UserProfileAccount[] {
  const { profiles, fromCache } = readStoredProfiles();
  if (!fromCache && typeof window !== 'undefined' && !hasAttemptedEmptyCacheSync) {
    hasAttemptedEmptyCacheSync = true;
    setTimeout(() => {
      syncUserProfilesFromApi();
    }, 10);
  }
  return profiles;
}

export async function renameAccount(
  slotNumber: 1 | 2 | 3,
  newName: string
): Promise<{ success: boolean; error?: string; daysRemaining?: number; nextAllowedDate?: string | null }> {
  const trimmed = newName.trim();
  if (!trimmed) return { success: false, error: 'Account name cannot be empty.' };

  const current = getUserProfiles();
  const target = current.find((p) => p.slotNumber === slotNumber);

  // Check client-side cooldown first
  if (target && target.canRename === false && (target.daysRemaining || 0) > 0) {
    return {
      success: false,
      error: `Account name was changed recently. Next rename available in ${target.daysRemaining} days (90-day cooldown).`,
      daysRemaining: target.daysRemaining,
      nextAllowedDate: target.nextAllowedDate,
    };
  }

  // Optimistic update locally
  const optimisticUpdated = current.map((p) => {
    if (p.slotNumber === slotNumber) {
      return {
        ...p,
        name: trimmed,
        shortName: trimmed,
        canRename: false,
        daysRemaining: 90,
        lastRenamedAt: new Date().toISOString(),
      };
    }
    return p;
  });

  if (typeof window !== 'undefined') {
    localStorage.setItem('tradinglekha_user_profiles', JSON.stringify(optimisticUpdated));
    window.dispatchEvent(new CustomEvent('accountProfilesUpdated', { detail: optimisticUpdated }));
    window.dispatchEvent(new CustomEvent('accountChanged', { detail: optimisticUpdated.find(p => p.slotNumber === slotNumber) }));
  }

  // Persist directly to PostgreSQL database with 90-day server enforcement
  try {
    const res = await fetch('/api/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot: slotNumber, name: trimmed }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      // Revert optimistic update on error
      if (typeof window !== 'undefined') {
        localStorage.setItem('tradinglekha_user_profiles', JSON.stringify(current));
        window.dispatchEvent(new CustomEvent('accountProfilesUpdated', { detail: current }));
      }
      return {
        success: false,
        error: data.error || 'Failed to rename account.',
        daysRemaining: data.daysRemaining,
        nextAllowedDate: data.nextAllowedDate,
      };
    }

    // Update with exact server cooldown response
    if (data.account) {
      const finalUpdated = current.map((p) => {
        if (p.slotNumber === slotNumber) {
          return {
            ...p,
            name: data.account.name || trimmed,
            shortName: data.account.name || trimmed,
            canRename: data.account.canRename ?? false,
            daysRemaining: data.account.daysRemaining ?? 90,
            lastRenamedAt: data.account.lastRenamedAt ?? new Date().toISOString(),
            nextAllowedDate: data.account.nextAllowedDate,
          };
        }
        return p;
      });
      saveUserProfiles(finalUpdated);
    }

    return { success: true };
  } catch (err: any) {
    console.error('Failed to persist account rename to database:', err);
    return { success: false, error: 'Network error persisting account name to database.' };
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
