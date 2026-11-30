import { MigrationInterface, QueryRunner } from 'typeorm';

export class DiscogsReleaseDetailMetadata1710000008000 implements MigrationInterface {
    name = 'DiscogsReleaseDetailMetadata1710000008000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "barcode" varchar(255)');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "tracklist" jsonb');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "genres" text[] NOT NULL DEFAULT ARRAY[]::text[]');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "styles" text[] NOT NULL DEFAULT ARRAY[]::text[]');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "formatDetails" jsonb');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "discogsIdentifiers" jsonb');
        await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_releases_barcode" ON "releases" ("barcode")');
        await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_releases_discogs_synced_at" ON "releases" ("discogsSyncedAt")');
        await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_collection_items_user_favorite_created" ON "collection_items" ("userId", "isFavorite", "createdAt" DESC)');
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP INDEX IF EXISTS "IDX_collection_items_user_favorite_created"');
        await queryRunner.query('DROP INDEX IF EXISTS "IDX_releases_discogs_synced_at"');
        await queryRunner.query('DROP INDEX IF EXISTS "IDX_releases_barcode"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "discogsIdentifiers"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "formatDetails"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "styles"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "genres"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "tracklist"');
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "barcode"');
    }
}
