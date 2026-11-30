import { MigrationInterface, QueryRunner } from 'typeorm';
export class CollectionItemCosts1710000000000 implements MigrationInterface {
    name = 'CollectionItemCosts1710000000000';
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "shippingCost" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "taxes" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "customsFees" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "additionalCosts" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "currentValue" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "valueCurrency" varchar(3) NOT NULL DEFAULT 'COP'`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "imageUrl" varchar(1000)`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "matrixRunoutA" text`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "matrixRunoutB" text`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "masteringLab" varchar(255)`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "pressingPlant" varchar(255)`);
        await queryRunner.query(`ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "artistName" varchar(255)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_collection_items_user_created" ON "collection_items" ("userId", "createdAt" DESC)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_collection_items_user_release" ON "collection_items" ("userId", "releaseId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_releases_artist_format" ON "releases" ("artistName", "format")`);
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'collection_items_sealedstatus_enum') THEN CREATE TYPE "collection_items_sealedstatus_enum" AS ENUM ('SEALED','OPENED','RESEALED','UNKNOWN'); END IF; END $$`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "sealedStatus" "collection_items_sealedstatus_enum" NOT NULL DEFAULT 'UNKNOWN'`);
        await queryRunner.query(`ALTER TABLE "collection_items" ADD COLUMN IF NOT EXISTS "isFavorite" boolean NOT NULL DEFAULT false`);
    }
    async down(queryRunner: QueryRunner): Promise<void> { await queryRunner.query(`DROP INDEX IF EXISTS "IDX_collection_items_user_created"`); await queryRunner.query(`DROP INDEX IF EXISTS "IDX_collection_items_user_release"`); await queryRunner.query(`DROP INDEX IF EXISTS "IDX_releases_artist_format"`); await queryRunner.query(`ALTER TABLE "releases" DROP COLUMN IF EXISTS "artistName", DROP COLUMN IF EXISTS "pressingPlant", DROP COLUMN IF EXISTS "masteringLab", DROP COLUMN IF EXISTS "matrixRunoutB", DROP COLUMN IF EXISTS "matrixRunoutA", DROP COLUMN IF EXISTS "imageUrl"`); await queryRunner.query(`ALTER TABLE "collection_items" DROP COLUMN IF EXISTS "valueCurrency", DROP COLUMN IF EXISTS "currentValue", DROP COLUMN IF EXISTS "additionalCosts", DROP COLUMN IF EXISTS "customsFees", DROP COLUMN IF EXISTS "taxes", DROP COLUMN IF EXISTS "shippingCost"`); }
}
