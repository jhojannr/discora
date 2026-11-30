import { MigrationInterface, QueryRunner } from 'typeorm';
export class ReleaseMarketValue1710000004000 implements MigrationInterface {
    name = 'ReleaseMarketValue1710000004000';
    async up(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketValue" numeric(12,2)'); await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "marketCurrency" varchar(3)'); }
    async down(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "marketCurrency", DROP COLUMN IF EXISTS "marketValue"'); }
}
