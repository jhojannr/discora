import { MigrationInterface, QueryRunner } from 'typeorm';

export class ArtistDiscogsId1710000006000 implements MigrationInterface {
  name = 'ArtistDiscogsId1710000006000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "releases" ADD COLUMN IF NOT EXISTS "artistDiscogsId" integer');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "releases" DROP COLUMN IF EXISTS "artistDiscogsId"');
  }
}
