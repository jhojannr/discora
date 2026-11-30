import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReleaseDiscogsSync1710000001000 implements MigrationInterface {
    name = 'ReleaseDiscogsSync1710000001000';
    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "discogsSyncedAt" timestamptz');
    }
    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "discogsSyncedAt"');
    }
}
