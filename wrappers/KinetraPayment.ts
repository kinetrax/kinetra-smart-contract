import {
    Address,
    beginCell,
    Cell,
    Contract,
    ContractABI,
    contractAddress,
    ContractProvider,
    Sender,
    SendMode
} from '@ton/core';

export type KinetraPaymentConfig = {
    commissionWallet: Address;
    commissionPercent: number; // in basis points (e.g., 500 = 5%)
};

export function kinetraPaymentConfigToCell(config: KinetraPaymentConfig): Cell {
    return beginCell()
        .storeAddress(config.commissionWallet)
        .storeUint(config.commissionPercent, 16) // 16 bits for percentage (0-65535 basis points)
        .endCell();
}

export class KinetraPayment implements Contract {
    abi: ContractABI = { name: 'KinetraPayment' }

    constructor(readonly address: Address, readonly init?: { code: Cell; data: Cell }) {}

    static createFromAddress(address: Address) {
        return new KinetraPayment(address);
    }

    static createFromConfig(config: KinetraPaymentConfig, code: Cell, workchain = 0) {
        const data = kinetraPaymentConfigToCell(config);
        const init = { code, data };
        return new KinetraPayment(contractAddress(workchain, init), init);
    }

    async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
        await provider.internal(via, {
            value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().endCell(),
        });
    }

    async sendPayment(
        provider: ContractProvider,
        via: Sender,
        value: bigint,
        target: Address
    ) {
        await provider.internal(via, {
            value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().storeAddress(target).endCell(),
        });
    }
}
