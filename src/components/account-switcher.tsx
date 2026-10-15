'use client';

import { useState, useEffect } from 'react';
import { PremiumFeatureModal } from "@/components/premium-feature-modal";
import { ChevronDown, Plus } from 'lucide-react';
import { Button } from 'react-aria-components';
import { Dropdown } from '@/components/base/dropdown/dropdown';

type Account = {
  id: string;
  name: string;
  type: string;
};

const ACCOUNTS: Account[] = [
  { id: '1', name: 'Main Equity', type: 'Equity' },
  // { id: '2', name: 'Crypto Alpha', type: 'Crypto' },
];

export function AccountSwitcher({ isPro = false }: { isPro?: boolean }) {
  const [activeAccountId, setActiveAccountId] = useState(ACCOUNTS[0].id);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const activeAccount = ACCOUNTS.find(a => a.id === activeAccountId) || ACCOUNTS[0];

  return (
    <>
      <Dropdown.Root>
        <Button className="flex items-center justify-between w-full gap-2 px-3 py-1.5 rounded-md hover:bg-muted transition-colors border border-transparent hover:border-border dark:hover:border-zinc-700 outline-none cursor-pointer bg-transparent">
          <div className="flex flex-col items-start">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider leading-none mb-1">Trading Account</span>
            <span className="text-sm font-bold text-foreground leading-none">{activeAccount.name}</span>
          </div>
          <ChevronDown size={14} className="text-muted-foreground ml-2" />
        </Button>
        
        <Dropdown.Popover className="w-56 p-1 bg-card rounded-xl shadow-lg border border-border">
          <Dropdown.Menu className="outline-none">
            {ACCOUNTS.map(acc => (
              <Dropdown.Item 
                key={acc.id}
                onAction={() => setActiveAccountId(acc.id)}
                label={acc.name}
                addon={acc.type}
              />
            ))}
            <Dropdown.Separator />
            <Dropdown.Item
              onAction={() => { if (!isPro) setShowUpgradeModal(true); }}
              label="Add New Account"
              icon={Plus}
            />
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown.Root>

      {/* Upgrade Modal for Basic Users */}
      {mounted && (
        <PremiumFeatureModal 
          isOpen={showUpgradeModal} 
          setIsOpen={setShowUpgradeModal} 
          featureName="Multiple Accounts" 
        />
      )}
    </>
  );
}
