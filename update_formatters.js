const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
    const fullPath = path.resolve(filePath);
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Add imports if missing
    if (!content.includes('formatNumberSystem')) {
        // Find a good place to inject import
        content = content.replace(
            /(import .*? from .*?;\n)/,
            `$1import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";\n`
        );
    }

    for (const r of replacements) {
        content = content.replace(r.search, r.replace);
    }
    
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log('Updated ' + filePath);
}

// 1. page.tsx
replaceInFile("src/app/dashboard/page.tsx", [
    { search: /const formatCompact = [^\n]+\n/, replace: '' },
    { search: /formatCompact\(stat\.value\)/g, replace: 'formatCompactNumber(stat.value, currency)' },
    { search: /Number\(stats\?\.grossProfit \|\| 0\)\.toLocaleString\(\)/g, replace: 'formatNumberSystem(Number(stats?.grossProfit || 0), currency)' },
    { search: /Math\.abs\(Number\(stats\?\.grossLoss \|\| 0\)\)\.toLocaleString\(\)/g, replace: 'formatNumberSystem(Math.abs(Number(stats?.grossLoss || 0)), currency)' },
    { search: /Math\.abs\(day\.pnl\)\.toLocaleString\('en-US', \{ minimumFractionDigits: 2, maximumFractionDigits: 2 \}\)/g, replace: 'formatNumberSystem(Math.abs(day.pnl), currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })' },
    { search: /Math\.abs\(trade\.realizedPnl \|\| 0\)\.toLocaleString\('en-US', \{ minimumFractionDigits: 2, maximumFractionDigits: 2 \}\)/g, replace: 'formatNumberSystem(Math.abs(trade.realizedPnl || 0), currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })' }
]);

// 2. analytics/page.tsx
replaceInFile("src/app/dashboard/analytics/page.tsx", [
    { search: /Math\.abs\(netPnl\)\.toLocaleString\(\)/g, replace: 'formatNumberSystem(Math.abs(netPnl), "USD")' }, // Wait, analytics doesn't have currency state in context. It uses "USD" hardcoded in `$`. Let's just fix the number format to use currency from context if available, else omit. Wait, I will use "USD" for now. Actually, analytics page doesn't have currency toggle, but we can default to "USD" or if it has currency context.
    { search: /Math\.abs\(stats\?\.maxDrawdown \|\| 0\)\.toLocaleString\(\)/g, replace: 'formatNumberSystem(Math.abs(stats?.maxDrawdown || 0), "USD")' },
    { search: /Math\.abs\(value\)\.toLocaleString\(\)/g, replace: 'formatNumberSystem(Math.abs(value), "USD")' }
]);

// 3. calendar-client.tsx
replaceInFile("src/app/dashboard/calendar/calendar-client.tsx", [
    { search: /Math\.abs\(stats\.totalPnl\)\.toLocaleString\('en-US', \{ maximumFractionDigits: 0 \}\)/g, replace: 'formatNumberSystem(Math.abs(stats.totalPnl), "USD", { maximumFractionDigits: 0 })' },
    { search: /Math\.abs\(Number\(trade\.realizedPnl\)\)\.toLocaleString\('en-US', \{ minimumFractionDigits: 2, maximumFractionDigits: 2 \}\)/g, replace: 'formatNumberSystem(Math.abs(Number(trade.realizedPnl)), "USD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })' }
]);

// 4. equity-chart.tsx
replaceInFile("src/components/equity-chart.tsx", [
    { search: /value\.toLocaleString\(\)/g, replace: 'formatNumberSystem(value, "USD")' }
]);

console.log("All done");
