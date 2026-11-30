import { MigrationInterface, QueryRunner } from 'typeorm';

export class DiscogsIncrementalMarketSync1710000009000 implements MigrationInterface {
    name = 'DiscogsIncrementalMarketSync1710000009000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "external_accounts" ADD COLUMN IF NOT EXISTS "collectionAddedCursor" timestamptz');
        await queryRunner.query('ALTER TABLE "external_accounts" ADD COLUMN IF NOT EXISTS "lastCollectionAuditAt" timestamptz');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketStatsSyncedAt" timestamptz');
        await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_releases_market_stats_synced_at" ON "releases" ("marketStatsSyncedAt")');
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP INDEX IF EXISTS "IDX_releases_market_stats_synced_at"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "marketStatsSyncedAt"');
        await queryRunner.query('ALTER TABLE "external_accounts" DROP COLUMN IF EXISTS "lastCollectionAuditAt"');
        await queryRunner.query('ALTER TABLE "external_accounts" DROP COLUMN IF EXISTS "collectionAddedCursor"');
    }
}
