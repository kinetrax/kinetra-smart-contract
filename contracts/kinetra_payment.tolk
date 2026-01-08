// Payment contract with commission
// State: commission_wallet (Address), commission_percent (uint16 in basis points)

fun onInternalMessage(in: InMessage) {
    // Load state from contract data
    let ds = getData().beginParse();
    let commission_wallet = ds.loadAddress();
    let commission_percent = ds.loadUint(16);
    
    // Get amount sent
    let amount = in.value;
    
    // Load target address from message body
    let target_address = in.body.loadAddress();
    
    // Calculate commission (basis points: 10000 = 100%)
    let commission = (amount * commission_percent) / 10000;
    let amount_to_target = amount - commission;
    
    // Send commission to commission wallet
    if (commission > 0) {
        let msg = beginCell()
            .storeUint(0, 1) // internal message flag
            .storeAddress(commission_wallet)
            .storeCoins(commission)
            .storeUint(0, 1 + 4 + 4 + 64 + 32 + 1 + 1) // default message flags
            .endCell();
        sendMessage(msg);
    }
    
    // Send remaining to target
    if (amount_to_target > 0) {
        let msg = beginCell()
            .storeUint(0, 1) // internal message flag
            .storeAddress(target_address)
            .storeCoins(amount_to_target)
            .storeUint(0, 1 + 4 + 4 + 64 + 32 + 1 + 1) // default message flags
            .endCell();
        sendMessage(msg);
    }
}
