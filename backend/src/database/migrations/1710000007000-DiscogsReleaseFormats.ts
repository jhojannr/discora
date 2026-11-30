import { MigrationInterface, QueryRunner } from 'typeorm';

export class DiscogsReleaseFormats1710000007000 implements MigrationInterface {
    name = 'DiscogsReleaseFormats1710000007000';

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" ALTER COLUMN "format" DROP DEFAULT');
        await queryRunner.query('ALTER TABLE "releases" ALTER COLUMN "format" TYPE varchar(120) USING "format"::text');
        await queryRunner.query(`UPDATE "releases" SET "format" = CASE UPPER("format") WHEN 'VINYL' THEN 'Vinyl' WHEN 'CD' THEN 'CD' WHEN 'CASSETTE' THEN 'Cassette' WHEN 'OTHER' THEN 'Other' ELSE "format" END`);
        await queryRunner.query(`ALTER TABLE "releases" ALTER COLUMN "format" SET DEFAULT 'Other'`);
        await queryRunner.query('DROP TYPE IF EXISTS "releases_format_enum"');
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DO $$ BEGIN CREATE TYPE "releases_format_enum" AS ENUM ('VINYL', 'CD', 'CASSETTE', 'OTHER'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`);
        await queryRunner.query('ALTER TABLE "releases" ALTER COLUMN "format" DROP DEFAULT');
        await queryRunner.query(`ALTER TABLE "releases" ALTER COLUMN "format" TYPE "releases_format_enum" USING CASE WHEN LOWER("format") LIKE '%vinyl%' THEN 'VINYL'::"releases_format_enum" WHEN LOWER("format") LIKE '%cassette%' THEN 'CASSETTE'::"releases_format_enum" WHEN LOWER("format") LIKE '%cd%' THEN 'CD'::"releases_format_enum" ELSE 'OTHER'::"releases_format_enum" END`);
        await queryRunner.query(`ALTER TABLE "releases" ALTER COLUMN "format" SET DEFAULT 'OTHER'`);
    }
}
