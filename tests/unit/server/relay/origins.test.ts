import { describe, expect, it } from 'vitest';
import { allowedOrigin } from '../../../../server/relay/src/origins';

const SITE = 'https://vrigstad-joyride.se';

describe('allowedOrigin', () => {
  it("takes the game's site and the game on this computer or the home network", () => {
    expect(allowedOrigin(SITE, SITE)).toBe(true);
    expect(allowedOrigin('http://localhost:5173', SITE)).toBe(true);
    expect(allowedOrigin('http://127.0.0.1:8043', SITE)).toBe(true);
    expect(allowedOrigin('http://localhost', SITE)).toBe(true);
    expect(allowedOrigin('http://192.168.1.20:5173', SITE)).toBe(true);
    expect(allowedOrigin('http://172.20.0.5:5173', SITE)).toBe(true);
  });

  it('refuses other sites, look-alikes and no origin', () => {
    expect(allowedOrigin(null, SITE)).toBe(false);
    expect(allowedOrigin('', SITE)).toBe(false);
    expect(allowedOrigin('http://vrigstad-joyride.se', SITE)).toBe(false);
    expect(allowedOrigin('https://vrigstad-joyride.se.example.com', SITE)).toBe(false);
    expect(allowedOrigin('https://evil.example', SITE)).toBe(false);
    expect(allowedOrigin('http://localhost.example.com', SITE)).toBe(false);
    expect(allowedOrigin('http://192.168.1.20.example.com', SITE)).toBe(false);
    expect(allowedOrigin('http://172.32.0.5', SITE)).toBe(false);
    expect(allowedOrigin('https://localhost:5173/', SITE)).toBe(false);
  });

  it('takes only local pages when the relay is told no site, as under wrangler dev', () => {
    expect(allowedOrigin(SITE, undefined)).toBe(false);
    expect(allowedOrigin('http://localhost:5173', undefined)).toBe(true);
  });
});
