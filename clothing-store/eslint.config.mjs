import next from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".next/**", "node_modules/**", "public/**", "next-env.d.ts"] },
  ...next,
  // React Compiler rules. This project doesn't use the compiler, and existing code relies on these patterns.
  { rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off" } },
];
export default config;
