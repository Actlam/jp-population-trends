import "server-only";
import * as v from "valibot";

export const ServerEnvSchema = v.object({
  POPULATION_API_BASE_URL: v.pipe(
    v.string("環境変数 POPULATION_API_BASE_URL が設定されていません"),
    v.url("POPULATION_API_BASE_URL は有効な URL である必要があります"),
  ),
  POPULATION_API_KEY: v.pipe(
    v.string("環境変数 POPULATION_API_KEY が設定されていません"),
    v.nonEmpty("環境変数 POPULATION_API_KEY が空です"),
  ),
});

export type ServerEnv = v.InferOutput<typeof ServerEnvSchema>;

export function getServerEnv(rawEnv: NodeJS.ProcessEnv = process.env): ServerEnv {
  return v.parse(ServerEnvSchema, {
    POPULATION_API_BASE_URL: rawEnv.POPULATION_API_BASE_URL,
    POPULATION_API_KEY: rawEnv.POPULATION_API_KEY,
  });
}
