import { MigrationInterface, QueryRunner } from 'typeorm';
export class ReleaseArtistImage1710000002000 implements MigrationInterface {
    name = 'ReleaseArtistImage1710000002000';
    async up(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "artistImageUrl" varchar(1000)'); }
    async down(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "artistImageUrl"'); }
}
