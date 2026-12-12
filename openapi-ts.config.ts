import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "https://docs.modrinth.com/openapi.yaml",
  output: {
    path: "src/types/modrinth",
    postProcess: ["prettier"],
  },
  plugins: ["@hey-api/typescript"],
});
