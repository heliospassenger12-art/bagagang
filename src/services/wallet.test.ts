import { WALLET_SOON_REASON, addTicketToWallet, walletAvailability } from './wallet';

describe('wallet (bientôt)', () => {
  it('annonce la création de passes comme « bientôt », avec un code de raison', () => {
    expect(walletAvailability()).toEqual({ addGeneratedPass: 'soon', reason: WALLET_SOON_REASON });
    expect(walletAvailability().reason).toMatch(/^[a-z_]+$/);
  });

  it('ne fait rien et répond « soon » quand on appuie sur le bouton', async () => {
    await expect(addTicketToWallet('ticket-1')).resolves.toEqual({ status: 'soon' });
  });
});
