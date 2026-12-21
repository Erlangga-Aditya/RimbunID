import { assertProductionConfig, isMockMode, loadConfig } from "./config.js";
import { buildApp } from "./app.js";

async function main(): Promise<void> {
  const config = loadConfig();
  assertProductionConfig(config);
  const app = buildApp(config);
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info(
    `RimbunID API siap di :${config.PORT} | model=${config.GEMINI_MODEL} | mock=${isMockMode(config)}`,
  );
}

main().catch((error) => {
  console.error("Gagal memulai RimbunID API:", error);
  process.exit(1);
});
