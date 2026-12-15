import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { databaseUrl } from "./env";
import * as schema from "./schema";

export { databaseUrl };

const client = postgres(databaseUrl()!);

export const db = drizzle(client, { schema });
