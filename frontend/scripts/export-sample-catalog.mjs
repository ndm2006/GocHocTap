import { sampleCatalog } from '../sample-catalog.ts';

// Copy this snapshot into a new Flyway migration when publishing catalog changes.
process.stdout.write(JSON.stringify(sampleCatalog, null, 2) + '\n');
