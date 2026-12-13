import path from 'path';
import Postgrator from 'postgrator';
import { Database } from '@Core/Database/Connection';

const MIGRATIONS_PATH = path.resolve(__dirname, 'Migrations/*');

export class Migrator {
    static async run(): Promise<void> {
        const postgrator = new Postgrator({
            migrationPattern: MIGRATIONS_PATH,
            driver: 'pg',
            schemaTable: 'schemaversion_server',
            execQuery: (query) => Database.query(query),
        });

        const applied = await postgrator.migrate();
        for (const migration of applied) {
            console.log(`Applied migration ${migration.filename}`);
        }
        const version = await postgrator.getDatabaseVersion();
        console.log(`Database schema at version ${version}`);
    }
}