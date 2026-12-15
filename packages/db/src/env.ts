export function databaseUrl() {
  return process.env.FREMO_DATABASE_URL ?? process.env.DATABASE_URL;
}
