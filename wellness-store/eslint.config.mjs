import next from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".next/**", "node_modules/**", "public/**", "next-env.d.ts"] },
  ...next,
  // Performance hints for the React Compiler, which this project doesn't use.
  { rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off" } },
];
export default config;
