'use client';

import { useState, useEffect } from 'react';
import { PremiumFeatureModal } from "@/components/premium-feature-modal";
import { ChevronDown, Check, Lock, Pencil, X, Check as CheckIcon, Clock, Plus } from 'lucide-react';
import { Button } from 'react-aria-components';
import { Dropdown } from '@/components/base/dropdown/dropdown';
import { toast } from 'sonner';

import {
  getUserProfiles,
  syncUserProfilesFromApi,
  UserProfileAccount,
  AccountOption,
  getTradeAccountCategory,
  ProfileTier,
  renameAccount,
} from '@/lib/trade-accounts';
import { useExchangeRate } from '@/lib/exchange-rate';
import { PlanBadge } from '@/components/plan-identifier';
import { getActiveCurrency } from '@/lib/currency';
import { getStoredTrades } from '@/lib/client-cache';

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
      const normalizedAcc = cachedAcc === 'main' ? 'profile_1' : cachedAcc;
      const existsInProfiles =
        normalizedAcc === 'profile_1' || userProfs.some((p) => p.id === normalizedAcc);
      if (existsInProfiles) {
        setActiveAccountId(normalizedAcc);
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
      const trades = getStoredTrades();
      const activeCurr = getActiveCurrency();
      setCurrency(activeCurr);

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

    // Fetch real account names & 90-day cooldown status from database
    // Force refresh if the resolved tier has more slots than the cached profiles
    const cachedCount = getUserProfiles().length;
    const needsForceSync = cachedCount < maxAllowedSlots;
    syncUserProfilesFromApi(needsForceSync).then((synced) => {
      if (Array.isArray(synced)) {
        setProfiles(synced);
      }
    });

    const handleSubscriptionSync = () => {
      loadProfilesAndState();
      syncUserProfilesFromApi(true).then((synced) => {
        if (Array.isArray(synced)) {
          setProfiles(synced);
        }
      });
    };

    const handleSync = () => {
      loadProfilesAndState();
      computeAccountPnls();
    };

    window.addEventListener('accountProfilesUpdated', handleSync);
    window.addEventListener('subscriptionUpdated', handleSubscriptionSync);
    window.addEventListener('accountChanged', handleSync);
    window.addEventListener('globalTradeSaved', handleSync);
    window.addEventListener('tradeSaved', handleSync);
    window.addEventListener('tradeDeleted', handleSync);
    window.addEventListener('tradesBatchDeleted', handleSync);
    window.addEventListener('tradesBatchMoved', handleSync);
    window.addEventListener('currencyChanged', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('accountProfilesUpdated', handleSync);
      window.removeEventListener('subscriptionUpdated', handleSubscriptionSync);
      window.removeEventListener('accountChanged', handleSync);
      window.removeEventListener('globalTradeSaved', handleSync);
      window.removeEventListener('tradeSaved', handleSync);
      window.removeEventListener('tradeDeleted', handleSync);
      window.removeEventListener('tradesBatchDeleted', handleSync);
      window.removeEventListener('tradesBatchMoved', handleSync);
      window.removeEventListener('currencyChanged', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [resolvedTier, isPro]);

  const handleSelectAccount = (acc: UserProfileAccount) => {
    const slotIndex = profiles.findIndex((p) => p.id === acc.id);
    const isReadOnly = Boolean(acc.isReadOnly) || slotIndex >= maxAllowedSlots;

    setActiveAccountId(acc.id);
    setIsMenuOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tradinglekha_active_account', acc.id);
      window.dispatchEvent(new CustomEvent('accountChanged', { detail: { ...acc, isReadOnly } }));
    }
    if (isReadOnly) {
      toast.info(`${acc.name} is in Read-Only mode on your current plan. Upgrade to add or edit trades.`);
    }
  };

  const handleStartRename = (e: React.MouseEvent, prof: UserProfileAccount) => {
    e.stopPropagation();
    if (prof.canRename === false && (prof.daysRemaining || 0) > 0) {
      toast.info(
        `Account name is locked for 90 days to preserve trade journal consistency. Next rename available in ${prof.daysRemaining} days.`
      );
      return;
    }
    setEditingSlot(prof.slotNumber);
    setRenameValue(prof.name);
  };

  const handleSaveRename = async (e: React.FormEvent | React.MouseEvent, slotNumber: 1 | 2 | 3) => {
    e.stopPropagation();
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;

    setIsRenaming(true);
    const result = await renameAccount(slotNumber, trimmed);
    setIsRenaming(false);

    if (!result.success) {
      toast.error(result.error || 'Failed to rename account.');
      loadProfilesAndState();
      return;
    }

    setEditingSlot(null);
    toast.success(`Account renamed to "${trimmed}". Next change available in 90 days.`);
    loadProfilesAndState();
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
              {(activeProfile.isReadOnly || activeProfile.slotNumber > maxAllowedSlots) && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider leading-none">
                  <Lock size={8} />
                  Read-Only
                </span>
              )}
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
                ? 'Essential: 1 Primary Account'
                : resolvedTier === 'pro'
                ? 'Pro: 2 Accounts (Primary & Secondary)'
                : 'Premium: 3 Accounts (Primary, Secondary & Additional)'}
            </p>
          </div>

          <div className="space-y-1 py-1">
            {profiles.map((prof, profIdx) => {
              const isSelected = prof.id === activeAccountId;
              const isReadOnly = Boolean(prof.isReadOnly) || profIdx >= maxAllowedSlots;
              const pnl = accountPnls[prof.id] ?? 0;
              const isEditing = !isReadOnly && editingSlot === prof.slotNumber;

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
                        value={renameValue}
                        maxLength={40}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveRename(e, prof.slotNumber);
                          if (e.key === 'Escape') setEditingSlot(null);
                        }}
                        placeholder="e.g. Main Account, Binary, Crypto"
                        className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-card border border-border text-foreground outline-none focus:border-foreground/40 font-medium"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleSaveRename(e, prof.slotNumber)}
                        disabled={isRenaming}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shrink-0 disabled:opacity-50"
                      >
                        {isRenaming ? "Saving..." : "Save"}
                      </button>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-sans">
                      Note: Once saved, this account name cannot be changed for 90 days.
                    </p>
                  </div>
                );
              }

              const isCooldownActive = prof.canRename === false && (prof.daysRemaining || 0) > 0;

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
                      {isReadOnly && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider shrink-0">
                          <Lock size={8} />
                          Read-Only
                        </span>
                      )}
                      {isSelected && <Check size={13} className="text-emerald-500 shrink-0" />}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-bold font-mono ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {formatPnl(pnl)}
                    </span>

                    {/* Pencil rename button or 90-day cooldown indicator (disabled on read-only accounts) */}
                    {isReadOnly ? null : isCooldownActive ? (
                      <button
                        type="button"
                        onClick={(e) => handleStartRename(e, prof)}
                        title={`Account name locked for 90 days (${prof.daysRemaining} days remaining)`}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-card border border-border/40 text-muted-foreground/80 hover:text-foreground text-[10px] font-mono transition-all cursor-pointer"
                      >
                        <Clock size={10} className="text-muted-foreground" />
                        <span>{prof.daysRemaining}d</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleStartRename(e, prof)}
                        title="Rename Account (90-Day Policy)"
                        className="p-1 rounded hover:bg-card border border-transparent hover:border-border text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Unlock Additional Account Buttons based on tier */}
            {resolvedTier === 'basic' && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  setUpgradeFeature('Secondary & Additional Trading Accounts (Pro / Premium)');
                  setShowUpgradeModal(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-xl border border-dashed border-emerald-500/30 mt-1.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Plus size={13} className="text-emerald-500" />
                  <span>Unlock additional account (Pro / Premium)</span>
                </div>
                <Lock size={11} className="opacity-70" />
              </button>
            )}

            {resolvedTier === 'pro' && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  setUpgradeFeature('3rd Trading Account (Premium Plan)');
                  setShowUpgradeModal(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 rounded-xl border border-dashed border-purple-500/30 mt-1.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Plus size={13} className="text-purple-500" />
                  <span>Unlock 3rd account (Premium)</span>
                </div>
                <Lock size={11} className="opacity-70" />
              </button>
            )}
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
