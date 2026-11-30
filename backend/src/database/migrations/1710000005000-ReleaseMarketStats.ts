import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReleaseMarketStats1710000005000 implements MigrationInterface {
    name = 'ReleaseMarketStats1710000005000';
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketLow" numeric(12,2)');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketMedian" numeric(12,2)');
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketHigh" numeric(12,2)');
    }
    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "marketHigh", DROP COLUMN IF EXISTS "marketMedian", DROP COLUMN IF EXISTS "marketLow"');
    }
}
