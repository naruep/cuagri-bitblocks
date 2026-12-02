/**
 * MakeCode project file for the micro:bit, so students import ONE file instead of pasting code and adding
 * the extension by hand.
 *
 * Format (read from microsoft/pxt webapp/src/app.tsx): a *.mkcd file whose first byte is "{" is read as plain
 * JSON (no LZMA needed): { meta: { cloudId, editor, name }, source: "<JSON string of the project files>" }.
 * "tsprj" = JavaScript project, so the code opens in MakeCode's JavaScript view.
 */
export const EXTENSION_NAME = 'Environment-and-Science-IoT';
/** pinned tag (exists on GitHub: v5.6.6 is the latest release); its own dependencies (OLED, RTC, ESP8266) come along */
export const EXTENSION_DEP = 'github:tinkertanker/pxt-iot-environment-kit#v5.6.6';

export interface ProjectFiles {
  'main.ts': string;
  'pxt.json': string;
  'README.md': string;
}

export function buildProjectFiles(name: string, code: string): ProjectFiles {
  const pxt = {
    name,
    description: 'Created with BitBlocks - Faculty of Integrated Agriculture, Chulalongkorn University',
    dependencies: { core: '*', [EXTENSION_NAME]: EXTENSION_DEP },
    files: ['main.ts', 'README.md'],
    preferredEditor: 'tsprj',
  };
  return {
    'main.ts': code,
    'pxt.json': JSON.stringify(pxt, null, 4),
    'README.md': `# ${name}\n\nCreated with BitBlocks (ELECFREAKS Smart Science IoT Kit).\n`,
  };
}

/** text of the .mkcd file */
export function buildMkcd(name: string, code: string): string {
  const files = buildProjectFiles(name, code);
  return JSON.stringify({
    meta: { cloudId: 'pxt/microbit', editor: 'tsprj', name },
    source: JSON.stringify(files),
  });
}
