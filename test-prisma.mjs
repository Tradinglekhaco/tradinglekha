
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  try {
    const user = await prisma.user.findFirst();
    if(!user) return console.log('No user');
    
    const trade = await prisma.trade.create({
      data: {
        userId: user.id,
        symbol: 'RELIANCE',
        side: 'LONG',
        entryPrice: 0,
        exitPrice: null,
        size: null,
        stopLoss: null,
        target: null,
        riskAmount: null,
        riskReward: null,
        timeframe: '',
        setup: '',
        tradeMetadata: { optionType: 'Call', payoutPercent: 85, result: 'Win' },
        entryReason: '',
        exitReason: undefined,
        lessonLearned: undefined,
        psychology: undefined,
        realizedPnl: null,
        openedAt: new Date(),
        closedAt: new Date(),
        status: 'CLOSED',
        assetClass: 'Binary',
        currency: 'USD',
      }
    });
    console.log('Trade created:', trade.id);
  } catch(e) {
    console.error('PRISMA ERROR:', e);
  } finally {
    await prisma.$disconnect();
  }
}
run();
