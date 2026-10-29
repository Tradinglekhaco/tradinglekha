'use client';

import { useState, useEffect } from 'react';
import { PremiumFeatureModal } from "@/components/premium-feature-modal";
import { ChevronDown, Check, Lock, Pencil, X, Check as CheckIcon } from 'lucide-react';
import { Button } from 'react-aria-components';
import { Dropdown } from '@/components/base/dropdown/dropdown';
import { toast } from 'sonner';

import {
  getUserProfiles,
  UserProfileAccount,
  AccountOption,
  getTradeAccountCategory,
  ProfileTier,
  renameAccount,
} from '@/lib/trade-accounts';
import { useExchangeRate } from '@/lib/exchange-rate';
import { PlanBadge } from '@/components/plan-identifier';

export type { AccountOption };

export function AccountSwitcher({
  isPro = false,
  tier,
}: {
  isPro?: boolean;
  tier?: ProfileTier;
}) {
  const [profiles, setProfiles] = useState<UserProfileAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState('profile_1');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState('');
  const [mounted, setMounted] = useState(false);
  const [accountPnls, setAccountPnls] = useState<Record<string, number>>({});
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const { rate: liveRate } = useExchangeRate();

  // Rename modal / inline edit state
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Resolve user tier: check props, cookies or localStorage
  const resolvedTier: ProfileTier =
    tier ||
    (typeof window !== 'undefined' &&
    (document.cookie.includes('mock_tier=premium') ||
      localStorage.getItem('tradinglekha_tier') === 'premium')
      ? 'premium'
      : isPro ||
        (typeof window !== 'undefined' &&
          (document.cookie.includes('mock_pro=true') ||
            localStorage.getItem('tradinglekha_tier') === 'pro'))
      ? 'pro'
      : 'basic');

  const maxAllowedSlots = resolvedTier === 'premium' ? 3 : resolvedTier === 'pro' ? 2 : 1;

  const loadProfilesAndState = () => {
    const userProfs = getUserProfiles();
    setProfiles(userProfs);

    const cachedAcc = localStorage.getItem('tradinglekha_active_account');
    if (cachedAcc) {
      if (
        cachedAcc === 'profile_1' ||
        cachedAcc === 'main' ||
        (cachedAcc === 'profile_2' && maxAllowedSlots >= 2) ||
        (cachedAcc === 'profile_3' && maxAllowedSlots >= 3)
      ) {
        setActiveAccountId(cachedAcc === 'main' ? 'profile_1' : cachedAcc);
      } else {
        setActiveAccountId('profile_1');
        localStorage.setItem('tradinglekha_active_account', 'profile_1');
      }
    } else {
      setActiveAccountId('profile_1');
      localStorage.setItem('tradinglekha_active_account', 'profile_1');
    }

    computeAccountPnls();
  };

  const computeAccountPnls = () => {
    try {
      const cached = localStorage.getItem('tradinglekha_trades');
      const activeCurr = (localStorage.getItem('tradinglekha_currency') || 'USD') as 'USD' | 'INR';
      setCurrency(activeCurr);

      if (!cached) return;
      const trades: any[] = JSON.parse(cached);
      if (!Array.isArray(trades)) return;

      const rate = liveRate || 95.0;

      const pnls: Record<string, number> = {
        profile_1: 0,
        profile_2: 0,
        profile_3: 0,
      };

      trades.forEach((t) => {
        const isIndian =
          t.currency === 'INR' ||
          (t.symbol &&
            (t.symbol.endsWith('.NS') ||
              t.symbol.endsWith('.BO') ||
              ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'NIFTY', 'BANKNIFTY', 'TATAMOTORS', 'SBIN'].includes(
                String(t.symbol).toUpperCase()
              )));
        const origCurr = isIndian ? 'INR' : (t.originalCurrency || t.currency || 'USD').toUpperCase();

        const rawPnl = Number(
          t.originalPnl !== undefined && t.originalPnl !== null
            ? t.originalPnl
            : (t.realizedPnl !== undefined && t.realizedPnl !== null ? t.realizedPnl : (t.pnl || 0))
        );

        let convPnl = rawPnl;
        if (activeCurr === 'INR' && origCurr === 'USD') {
          convPnl = rawPnl * rate;
        } else if (activeCurr === 'USD' && origCurr === 'INR') {
          convPnl = rawPnl / rate;
        }

        const cat = getTradeAccountCategory(t);
        let slotId = 'profile_1';
        if (cat === 'profile_2' || cat === 'secondary' || cat === 'binary') {
          slotId = 'profile_2';
        } else if (cat === 'profile_3' || cat === 'additional' || cat === 'other') {
          slotId = 'profile_3';
        } else {
          slotId = 'profile_1';
        }

        pnls[slotId] = (pnls[slotId] || 0) + convPnl;
      });

      setAccountPnls(pnls);
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    setMounted(true);
    loadProfilesAndState();

    const handleSync = () => {
      loadProfilesAndState();
      computeAccountPnls();
    };

    window.addEventListener('accountProfilesUpdated', handleSync);
    window.addEventListener('accountChanged', handleSync);
    window.addEventListener('globalTradeSaved', handleSync);
    window.addEventListener('tradeSaved', handleSync);
    window.addEventListener('currencyChanged', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('accountProfilesUpdated', handleSync);
      window.removeEventListener('accountChanged', handleSync);
      window.removeEventListener('globalTradeSaved', handleSync);
      window.removeEventListener('tradeSaved', handleSync);
      window.removeEventListener('currencyChanged', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [resolvedTier, isPro]);

  const handleSelectAccount = (acc: UserProfileAccount) => {
    const slotIndex = profiles.findIndex((p) => p.id === acc.id);
    if (slotIndex >= maxAllowedSlots) {
      setIsMenuOpen(false);
      setUpgradeFeature(
        slotIndex === 1
          ? 'Secondary Account (Available on Pro & Premium Plans)'
          : 'Additional Account (Available on Premium Plan)'
      );
      setShowUpgradeModal(true);
      return;
    }

    setActiveAccountId(acc.id);
    setIsMenuOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tradinglekha_active_account', acc.id);
      window.dispatchEvent(new CustomEvent('accountChanged', { detail: acc }));
    }
  };

  const handleStartRename = (e: React.MouseEvent, prof: UserProfileAccount) => {
    e.stopPropagation();
    setEditingSlot(prof.slotNumber);
    setRenameValue(prof.name);
  };

  const handleSaveRename = (e: React.FormEvent | React.MouseEvent, slotNumber: 1 | 2 | 3) => {
    e.stopPropagation();
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;

    // Instant optimistic update (0ms latency for seamless UX)
    setProfiles((prev) =>
      prev.map((p) => (p.slotNumber === slotNumber ? { ...p, name: trimmed, shortName: trimmed } : p))
    );
    setEditingSlot(null);
    toast.success(`Account renamed to "${trimmed}"`);

    // Persist locally & sync to database asynchronously
    renameAccount(slotNumber, trimmed).then((success) => {
      if (!success) {
        console.warn('Backend sync failed, saved in local storage.');
      }
      loadProfilesAndState();
    });
  };

  const activeProfile = profiles.find((a) => a.id === activeAccountId) || profiles[0] || {
    id: 'profile_1',
    name: 'Primary Account',
    slotNumber: 1,
    requiredTier: 'basic',
  };

  const activePnl = accountPnls[activeAccountId] ?? 0;
  const currSymbol = currency === 'USD' ? '$' : '₹';

  const formatPnl = (val: number) => {
    const abs = Math.abs(val);
    let formatted = '';
    if (currency === 'INR') {
      if (abs >= 10000000) {
        formatted = `${(abs / 10000000).toFixed(2)}Cr`;
      } else if (abs >= 100000) {
        formatted = `${(abs / 100000).toFixed(2)}L`;
      } else if (abs >= 1000) {
        formatted = `${(abs / 1000).toFixed(1)}k`;
      } else {
        formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 0 });
      }
    } else {
      if (abs >= 1000000) {
        formatted = `${(abs / 1000000).toFixed(2)}M`;
      } else if (abs >= 1000) {
        formatted = `${(abs / 1000).toFixed(1)}k`;
      } else {
        formatted = abs.toFixed(2);
      }
    }
    return `${val >= 0 ? '+' : '-'}${currSymbol}${formatted}`;
  };

  if (!mounted) return null;

  return (
    <>
      <Dropdown.Root isOpen={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <Button className="flex items-center justify-between w-full min-w-[190px] gap-2 px-3 py-1.5 rounded-xl hover:bg-secondary/70 transition-all border border-border hover:border-foreground/20 outline-none focus:outline-none focus:ring-0 active:outline-none cursor-pointer bg-card shadow-xs">
          <div className="flex flex-col items-start text-left min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider leading-none">
                ACCOUNT
              </span>
              <PlanBadge plan={resolvedTier} size="xs" />
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-foreground leading-none truncate max-w-[120px]">
                {activeProfile.name}
              </span>
              <span className={`text-[10px] font-bold leading-none ${activePnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatPnl(activePnl)}
              </span>
            </div>
          </div>
          <ChevronDown size={14} className="text-muted-foreground shrink-0" />
        </Button>
        
        <Dropdown.Popover className="w-80 p-2 bg-card rounded-2xl shadow-xl border border-border">
          <div className="px-3 py-2 border-b border-border mb-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-foreground">Switch Account</p>
                <PlanBadge plan={resolvedTier} size="xs" />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {resolvedTier === 'basic'
                ? 'Basic: 1 Primary Account'
                : resolvedTier === 'pro'
                ? 'Pro: 2 Accounts (Primary & Secondary)'
                : 'Premium: 3 Accounts (Primary, Secondary & Additional)'}
            </p>
          </div>

          <div className="space-y-1 py-1">
            {profiles.map((prof, idx) => {
              const isSelected = prof.id === activeAccountId;
              const isLocked = idx >= maxAllowedSlots;
              const pnl = accountPnls[prof.id] ?? 0;
              const isEditing = editingSlot === prof.slotNumber;

              if (isEditing) {
                return (
                  <div
                    key={prof.id}
                    className="p-2 rounded-xl bg-secondary border border-border space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                      <span>Rename Account</span>
                      <button
                        type="button"
                        onClick={() => setEditingSlot(null)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveRename(e, prof.slotNumber);
                          if (e.key === 'Escape') setEditingSlot(null);
                        }}
                        placeholder="e.g. Binary, Forex, Crypto"
                        className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-card border border-border text-foreground outline-none focus:border-foreground/40 font-medium"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleSaveRename(e, prof.slotNumber)}
                        disabled={isRenaming}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shrink-0"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={prof.id}
                  onClick={() => handleSelectAccount(prof)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-secondary text-foreground font-semibold border border-border shadow-xs"
                      : "hover:bg-secondary/60 text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  <div className="min-w-0 pr-2 flex-1">
                    <div className="text-xs font-bold text-foreground truncate flex items-center gap-1.5">
                      {prof.name}
                      {isSelected && <Check size={13} className="text-emerald-500 shrink-0" />}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-bold font-mono ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {formatPnl(pnl)}
                    </span>

                    {/* Pencil rename button for accessible accounts */}
                    {!isLocked ? (
                      <button
                        type="button"
                        onClick={(e) => handleStartRename(e, prof)}
                        title="Rename Account"
                        className="p-1 rounded hover:bg-card border border-transparent hover:border-border text-muted-foreground hover:text-foreground transition-all"
                      >
                        <Pencil size={12} />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Lock size={10} className="text-muted-foreground" />
                        <PlanBadge plan={prof.requiredTier} size="xs" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Dropdown.Popover>
      </Dropdown.Root>

      <PremiumFeatureModal
        isOpen={showUpgradeModal}
        setIsOpen={setShowUpgradeModal}
        featureName={upgradeFeature}
      />
    </>
  );
}
