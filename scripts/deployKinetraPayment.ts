import { Address, toNano } from '@ton/core';
import { KinetraPayment } from '../wrappers/KinetraPayment';
import { compile, NetworkProvider } from '@ton/blueprint';

export async function run(provider: NetworkProvider) {
    // Read environment variables
    const commissionWalletStr = process.env.COMMISSION_WALLET;
    const commissionPercentStr = process.env.COMMISSION_PERCENT;

    if (!commissionWalletStr) {
        throw new Error('COMMISSION_WALLET environment variable is not set');
    }
    if (!commissionPercentStr) {
        throw new Error('COMMISSION_PERCENT environment variable is not set');
    }

    const commissionWallet = Address.parse(commissionWalletStr);
    const commissionPercent = parseInt(commissionPercentStr, 10);

    if (isNaN(commissionPercent) || commissionPercent < 0 || commissionPercent > 10000) {
        throw new Error('COMMISSION_PERCENT must be a number between 0 and 10000 (basis points)');
    }

    const kinetraPayment = provider.open(
        KinetraPayment.createFromConfig(
            {
                commissionWallet,
                commissionPercent,
            },
            await compile('KinetraPayment')
        )
    );

    await kinetraPayment.sendDeploy(provider.sender(), toNano('0.05'));

    await provider.waitForDeploy(kinetraPayment.address);

    console.log('KinetraPayment deployed at:', kinetraPayment.address);
    console.log('Commission wallet:', commissionWallet);
    console.log('Commission percent:', commissionPercent, 'basis points (', commissionPercent / 100, '%)');
}
