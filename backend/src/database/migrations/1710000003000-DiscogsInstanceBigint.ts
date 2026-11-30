import { MigrationInterface, QueryRunner } from 'typeorm';
export class DiscogsInstanceBigint1710000003000 implements MigrationInterface {
    name = 'DiscogsInstanceBigint1710000003000';
    async up(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "collection_items" ALTER COLUMN "discogsInstanceId" TYPE bigint'); }
    async down(queryRunner: QueryRunner): Promise<void> { await queryRunner.query('ALTER TABLE "collection_items" ALTER COLUMN "discogsInstanceId" TYPE integer'); }
}
