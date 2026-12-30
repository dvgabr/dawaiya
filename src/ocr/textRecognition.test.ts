const mockRequireOptional = jest.fn();

jest.mock('expo', () => ({
  requireOptionalNativeModule: (name: string) => mockRequireOptional(name),
}));

function loadModule() {
  let loaded: typeof import('./textRecognition') | undefined;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('./textRecognition') as typeof import('./textRecognition');
  });
  if (!loaded) throw new Error('module did not load');
  return loaded;
}

describe('text recognition availability', () => {
  beforeEach(() => {
    mockRequireOptional.mockReset();
  });

  it('asks for the module by the name the library registers', () => {
    mockRequireOptional.mockReturnValue(null);
    loadModule().isTextRecognitionAvailable();
    expect(mockRequireOptional).toHaveBeenCalledWith('RNMLKitTextRecognition');
  });

  it('is unavailable in a build without the native module (Expo Go)', () => {
    mockRequireOptional.mockReturnValue(null);
    const { isTextRecognitionAvailable, readSheetText } = loadModule();
    expect(isTextRecognitionAvailable()).toBe(false);
    return expect(readSheetText('file:///sheet.jpg')).rejects.toThrow(/not available/);
  });

  it('is unavailable when the module exists but has no recognizeText', () => {
    mockRequireOptional.mockReturnValue({ somethingElse: () => null });
    expect(loadModule().isTextRecognitionAvailable()).toBe(false);
  });

  it('survives a module lookup that throws', () => {
    mockRequireOptional.mockImplementation(() => {
      throw new Error('no native module');
    });
    expect(loadModule().isTextRecognitionAvailable()).toBe(false);
  });

  it('is available once the native module is there', () => {
    mockRequireOptional.mockReturnValue({ recognizeText: jest.fn() });
    expect(loadModule().isTextRecognitionAvailable()).toBe(true);
  });

  it('returns the recognised text, trimmed', async () => {
    const recognizeText = jest.fn().mockResolvedValue({ text: '  Hemoglobin 11.2 g/dL  ' });
    mockRequireOptional.mockReturnValue({ recognizeText });
    const { readSheetText } = loadModule();
    await expect(readSheetText('file:///sheet.jpg')).resolves.toBe('Hemoglobin 11.2 g/dL');
    expect(recognizeText).toHaveBeenCalledWith('file:///sheet.jpg');
  });

  it('reads an empty result as an empty string instead of failing', async () => {
    mockRequireOptional.mockReturnValue({ recognizeText: jest.fn().mockResolvedValue(null) });
    const { readSheetText } = loadModule();
    await expect(readSheetText('file:///blank.jpg')).resolves.toBe('');
  });

  it('looks the module up once, not on every call', () => {
    mockRequireOptional.mockReturnValue({ recognizeText: jest.fn() });
    const { isTextRecognitionAvailable } = loadModule();
    isTextRecognitionAvailable();
    isTextRecognitionAvailable();
    expect(mockRequireOptional).toHaveBeenCalledTimes(1);
  });
});
