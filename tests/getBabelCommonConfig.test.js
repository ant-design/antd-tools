const { transformSync } = require('@babel/core');
const fs = require('fs');
const os = require('os');
const path = require('path');

describe('getBabelCommonConfig', () => {
  it('transforms static class blocks before classes', () => {
    const originalCwd = process.cwd();
    process.chdir(path.join(__dirname, 'fixtures/browserslist-project'));

    try {
      const configPath = require.resolve('../lib/getBabelCommonConfig');
      const projectHelperPath = require.resolve('../lib/utils/projectHelper');
      delete require.cache[configPath];
      delete require.cache[projectHelperPath];
      const getBabelCommonConfig = require(configPath).default;

      const { code } = transformSync(
        `
          export class Example {
            #value;
            static #ready;

            static {
              this.#ready = true;
            }
          }
        `,
        getBabelCommonConfig(),
      );

      expect(code).not.toContain('static {');
    } finally {
      process.chdir(originalCwd);
    }
  });

  it('falls back to default @babel/runtime version when package.json has no dependencies', () => {
    const originalCwd = process.cwd();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antd-tools-no-deps-'));
    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'no-deps-project' })
    );
    process.chdir(tmpDir);

    try {
      const configPath = require.resolve('../lib/getBabelCommonConfig');
      const projectHelperPath = require.resolve('../lib/utils/projectHelper');
      delete require.cache[configPath];
      delete require.cache[projectHelperPath];
      const getBabelCommonConfig = require(configPath).default;

      const config = getBabelCommonConfig();
      const runtimePlugin = config.plugins.find(
        plugin =>
          Array.isArray(plugin) &&
          typeof plugin[0] === 'string' &&
          plugin[0].includes('plugin-transform-runtime')
      );

      expect(runtimePlugin).toBeDefined();
      expect(runtimePlugin[1].version).toBe('^7.10.4');
    } finally {
      process.chdir(originalCwd);
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
