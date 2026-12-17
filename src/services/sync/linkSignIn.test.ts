import { readLinkParams } from './linkSignIn';

describe('lien de connexion (version web)', () => {
  it('lit la session renvoyée par Supabase', () => {
    expect(readLinkParams('#access_token=aaa&expires_in=3600&refresh_token=bbb&token_type=bearer&type=magiclink')).toEqual({
      kind: 'session',
      accessToken: 'aaa',
      refreshToken: 'bbb',
    });
  });

  it('repère un lien trop vieux', () => {
    expect(readLinkParams('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid')).toEqual({
      kind: 'error',
      code: 'otp_expired',
    });
  });

  it('ignore une adresse ordinaire', () => {
    expect(readLinkParams('')).toBeNull();
    expect(readLinkParams('#section')).toBeNull();
    expect(readLinkParams('#access_token=seul')).toBeNull();
  });
});
