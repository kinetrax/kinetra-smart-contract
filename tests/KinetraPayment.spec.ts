import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { Cell, toNano, Address } from '@ton/core';
import { KinetraPayment } from '../wrappers/KinetraPayment';
import '@ton/test-utils';
import { compile } from '@ton/blueprint';

describe('KinetraPayment', () => {
    let code: Cell;

    beforeAll(async () => {
        code = await compile('KinetraPayment');
    });

    let blockchain: Blockchain;
    let deployer: SandboxContract<TreasuryContract>;
    let commissionWallet: SandboxContract<TreasuryContract>;
    let targetWallet: SandboxContract<TreasuryContract>;
    let kinetraPayment: SandboxContract<KinetraPayment>;

    beforeEach(async () => {
        blockchain = await Blockchain.create();

        deployer = await blockchain.treasury('deployer');
        commissionWallet = await blockchain.treasury('commission');
        targetWallet = await blockchain.treasury('target');

        kinetraPayment = blockchain.openContract(
            KinetraPayment.createFromConfig(
                {
                    commissionWallet: commissionWallet.address,
                    commissionPercent: 500, // 5% in basis points
                },
                code
            )
        );

        const deployResult = await kinetraPayment.sendDeploy(deployer.getSender(), toNano('0.05'));

        expect(deployResult.transactions).toHaveTransaction({
            from: deployer.address,
            to: kinetraPayment.address,
            deploy: true,
            success: true,
        });
    });

    it('should deploy', async () => {
        // the check is done inside beforeEach
        // blockchain and kinetraPayment are ready to use
    });

    it('should send payment with commission', async () => {
        const paymentAmount = toNano('10');
        const commissionPercent = 500; // 5%
        const expectedCommission = (paymentAmount * BigInt(commissionPercent)) / BigInt(10000);
        const expectedTargetAmount = paymentAmount - expectedCommission;

        const initialCommissionBalance = await commissionWallet.getBalance();
        const initialTargetBalance = await targetWallet.getBalance();

        await kinetraPayment.sendPayment(deployer.getSender(), paymentAmount, targetWallet.address);

        // Wait for transactions to complete
        await blockchain.waitForTransaction(kinetraPayment.address);

        const finalCommissionBalance = await commissionWallet.getBalance();
        const finalTargetBalance = await targetWallet.getBalance();

        // Check commission was received (accounting for gas)
        expect(finalCommissionBalance - initialCommissionBalance).toBeGreaterThanOrEqual(expectedCommission - toNano('0.01'));
        
        // Check target received remaining amount (accounting for gas)
        expect(finalTargetBalance - initialTargetBalance).toBeGreaterThanOrEqual(expectedTargetAmount - toNano('0.01'));
    });
});
