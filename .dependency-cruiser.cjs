/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "Circular imports make load order fragile and hide bad boundaries. Move the shared part into its own module that both sides import.",
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
    {
      name: "lib-not-to-ui",
      severity: "error",
      comment:
        "lib/ holds logic and data access that any page or route can reuse. It must not depend on components/ or app/; move the shared piece into lib/ instead.",
      from: { path: "^lib/" },
      to: { path: "^(components|app)/" },
    },
    {
      name: "components-not-to-app",
      severity: "error",
      comment:
        "Components are reused across pages, so they must not import from a page or route in app/. Pass the data in as props or move it into lib/. Server actions (app/**/actions.ts) are the exception.",
      from: { path: "^components/" },
      to: { path: "^app/", pathNot: "/actions\\.ts$" },
    },
    {
      name: "api-not-to-components",
      severity: "error",
      comment:
        "API routes return JSON, not UI. Import logic from lib/, not from components/.",
      from: { path: "^app/api/" },
      to: { path: "^components/" },
    },
    {
      name: "models-only-from-server",
      severity: "error",
      comment:
        "Database models are server code. Read data through lib/server/ (or lib/data/), and import only types into components.",
      from: { path: "^(components|hooks)/" },
      to: {
        path: "^(lib/db|models)/",
        dependencyTypesNot: ["type-only"],
      },
    },
    {
      name: "not-to-tests",
      severity: "error",
      comment: "Application code must not import test code.",
      from: { pathNot: "^tests/" },
      to: { path: "^tests/" },
    },
    {
      name: "not-to-dev-dep",
      severity: "error",
      comment:
        "This package is a devDependency, so it is not installed in production. Move it to dependencies if the app really needs it at runtime.",
      from: { path: "^(app|components|hooks|lib|models|types)/" },
      to: {
        dependencyTypes: ["npm-dev"],
        dependencyTypesNot: ["type-only"],
        pathNot: ["node_modules/@types/"],
      },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      comment:
        "This import does not resolve. Check the path, or add the package to package.json.",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "no-non-package-json",
      severity: "error",
      comment:
        "This package is imported but not listed in package.json, so it only works by accident. Add it with pnpm add.",
      from: {},
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
  ],
  options: {
    doNotFollow: { path: ["node_modules"] },
    exclude: { path: ["^\\.next/"] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["module", "main", "types", "typings"],
    },
    skipAnalysisNotInRules: true,
  },
};
