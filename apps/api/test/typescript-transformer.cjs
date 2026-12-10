const { transformSync } = require('esbuild');

module.exports = {
  process(source, filename) {
    const result = transformSync(source, {
      format: 'esm',
      loader: filename.endsWith('.tsx') ? 'tsx' : 'ts',
      sourcefile: filename,
      target: 'node26',
    });
    return { code: result.code };
  },
};
