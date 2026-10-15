const fs = require('fs');
const file = 'src/app/dashboard/journal/page.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('formatCompactNumber')) {
    content = content.replace(/(import .*? from .*?;\n)/, '$1import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";\n');
}

// Replace `.toFixed(2)` safely by regexing the whole Net PnL value block
content = content.replace(/\$\\{Math\.abs\(Number\(trade\.realizedPnl\)\)\.toFixed\(2\)\\}/g, '${formatCompactNumber(Math.abs(Number(trade.realizedPnl)), "USD")}');

fs.writeFileSync(file, content);
console.log('Done!');
