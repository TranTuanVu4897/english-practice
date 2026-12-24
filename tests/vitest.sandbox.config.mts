import ts from 'typescript';

// Keep testing in-process in environments that disallow spawning esbuild/net use.
// Type checking remains a separate `tsc --noEmit` check.
export default {
  resolve: { preserveSymlinks: true },
  esbuild: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [{
    name: 'qa-typescript-in-process',
    enforce: 'pre' as const,
    transform(source: string, id: string) {
      if (!/\.[cm]?tsx?(?:\?|$)/.test(id) || id.includes('node_modules')) return;
      return ts.transpileModule(source, {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, sourceMap: true },
        fileName: id,
      }).outputText;
    },
  }],
  test: { include: ['tests/*.test.ts'], pool: 'threads', maxWorkers: 1, fileParallelism: false },
};
