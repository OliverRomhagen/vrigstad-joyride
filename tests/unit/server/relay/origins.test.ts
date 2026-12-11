import { describe, expect, it } from 'vitest';
import { allowedOrigin } from '../../../../server/relay/src/origins';

describe('allowedOrigin', () => {
  it("takes the game's site and the game on this computer", () => {
    expect(allowedOrigin('https://vrigstad-joyride.se')).toBe(true);
    expect(allowedOrigin('http://localhost:5173')).toBe(true);
    expect(allowedOrigin('http://127.0.0.1:8043')).toBe(true);
    expect(allowedOrigin('http://localhost')).toBe(true);
    expect(allowedOrigin('http://192.168.1.20:5173')).toBe(true);
  });

  it('refuses other sites, look-alikes and no origin', () => {
    expect(allowedOrigin(null)).toBe(false);
    expect(allowedOrigin('')).toBe(false);
    expect(allowedOrigin('http://vrigstad-joyride.se')).toBe(false);
    expect(allowedOrigin('https://vrigstad-joyride.se.example.com')).toBe(false);
    expect(allowedOrigin('https://evil.example')).toBe(false);
    expect(allowedOrigin('http://localhost.example.com')).toBe(false);
    expect(allowedOrigin('http://192.168.1.20.example.com')).toBe(false);
  });
});
