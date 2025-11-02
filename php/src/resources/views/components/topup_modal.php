<div id="topupModal" class="topup-modal-overlay" style="display: none;">
    <div class="topup-modal-container">
        <div class="topup-modal-header">
            <h3>Top-up Saldo</h3>
            <button class="topup-modal-close" id="topupModalClose">&times;</button>
        </div>
        <div class="topup-modal-body">
            <p class="topup-info">Masukkan jumlah saldo yang ingin ditambahkan</p>
            <div class="topup-form">
                <label for="topupAmount">Jumlah Top-up</label>
                <input 
                    type="number" 
                    id="topupAmount" 
                    placeholder="Minimal Rp 10.000"
                    min="10000"
                    max="10000000"
                    step="1000"
                />
                <div class="topup-quick-amounts">
                    <button class="quick-amount" data-amount="50000">Rp 50.000</button>
                    <button class="quick-amount" data-amount="100000">Rp 100.000</button>
                    <button class="quick-amount" data-amount="500000">Rp 500.000</button>
                    <button class="quick-amount" data-amount="1000000">Rp 1.000.000</button>
                </div>
                <p class="topup-note">*Maksimal top-up: Rp 10.000.000</p>
            </div>
        </div>
        <div class="topup-modal-footer">
            <button class="btn-secondary" id="topupModalCancel">Batal</button>
            <button class="btn-primary" id="topupModalSubmit">Top-up Sekarang</button>
        </div>
    </div>
</div>
