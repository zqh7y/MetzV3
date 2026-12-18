import { readPreview } from '@/ui/preview';

describe('readPreview', () => {
  it('reads nothing when it is off (a release build, or a phone)', () => {
    expect(readPreview('?accent=blue&google=1', false)).toEqual({ accent: null, google: false });
  });

  it('reads the colour and the Google row in a development browser', () => {
    expect(readPreview('?accent=blue&google=1', true)).toEqual({ accent: 'blue', google: true });
    expect(readPreview('', true)).toEqual({ accent: null, google: false });
  });

  it('shows the Google row only for exactly google=1', () => {
    expect(readPreview('?google=true', true).google).toBe(false);
    expect(readPreview('?google=0', true).google).toBe(false);
  });
});
