import { MigrationInterface, QueryRunner } from 'typeorm';

export class DiscogsCollectionValuationHistory1710000010000 implements MigrationInterface {
    name = 'DiscogsCollectionValuationHistory1710000010000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "discogs_collection_valuations" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "externalAccountId" uuid NOT NULL,
            "minimum" numeric(14,2),
            "median" numeric(14,2),
            "maximum" numeric(14,2),
            "currency" varchar(3),
            "recordedAt" timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT "PK_discogs_collection_valuations" PRIMARY KEY ("id"),
            CONSTRAINT "FK_discogs_collection_valuations_external_account" FOREIGN KEY ("externalAccountId") REFERENCES "external_accounts"("id") ON DELETE CASCADE
        )`);
        await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_discogs_collection_valuations_account_recorded" ON "discogs_collection_valuations" ("externalAccountId", "recordedAt" DESC)');
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP INDEX IF EXISTS "IDX_discogs_collection_valuations_account_recorded"');
        await queryRunner.query('DROP TABLE IF EXISTS "discogs_collection_valuations"');
    }
}
