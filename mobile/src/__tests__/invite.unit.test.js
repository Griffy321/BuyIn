import { makeInvite, readInvite } from '../invite';
import { DEFAULT_CHIPS } from '../gameSetup';
import { chipName } from '../theme';

// The host's QR code carries the session and the chip values, so a bad round trip
// would put a joining player in the wrong game or with the wrong chips.

const sessionId = 'X12pOdO4xwLw9RTDTqJUry6Dzzf4w6hY';

describe('makeInvite + readInvite', () => {
  it('reads back exactly what the host put in', () => {
    const chips = [...DEFAULT_CHIPS, { color: '#E3A712', value: 0.1 }];
    const text = makeInvite({ sessionId, venueId: 'casino', chips });

    expect(readInvite(text)).toEqual({ sessionId, venueId: 'casino', chips });
  });

  it('stays small enough to scan easily', () => {
    const text = makeInvite({ sessionId, venueId: 'back-alley', chips: DEFAULT_CHIPS });
    expect(text.length).toBeLessThan(250);
  });

  it('ignores QR codes that are not BuyIn invites', () => {
    expect(readInvite('https://menu.example')).toBeNull();
    expect(readInvite('{"app":"other","s":"x","c":[["FFFFFF",25]]}')).toBeNull();
    expect(readInvite('null')).toBeNull();
  });

  it('rejects invites with broken chips', () => {
    expect(readInvite('{"app":"buyin","s":"x","c":[]}')).toBeNull();
    expect(readInvite('{"app":"buyin","s":"x","c":[["FFFFFF",0]]}')).toBeNull();
    expect(readInvite('{"app":"buyin","s":"x","c":[["FFFFFF",2.5]]}')).toBeNull();
    expect(readInvite('{"app":"buyin","s":"x","c":["FFFFFF"]}')).toBeNull();
  });

  it('still works without a venue', () => {
    expect(readInvite('{"app":"buyin","s":"x","c":[["FFFFFF",25]]}').venueId).toBeNull();
  });
});

describe('chipName', () => {
  it('names a chip colour whatever its case', () => {
    expect(chipName('#e3a712')).toBe('Yellow');
    expect(chipName('#E3A712')).toBe('Yellow');
  });

  it('falls back to "Chip" for unknown colours', () => {
    expect(chipName('#123456')).toBe('Chip');
  });
});
