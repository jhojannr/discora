import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'discogs_collection_valuations' })
@Index('IDX_discogs_collection_valuations_account_recorded', ['externalAccountId', 'recordedAt'])
export class DiscogsCollectionValuation {
    @PrimaryGeneratedColumn('uuid') id!: string;

    @Column({ type: 'uuid' }) externalAccountId!: string;

    @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true }) minimum!: string | null;

    @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true }) median!: string | null;

    @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true }) maximum!: string | null;

    @Column({ type: 'varchar', length: 3, nullable: true }) currency!: string | null;

    @CreateDateColumn({ type: 'timestamptz' }) recordedAt!: Date;
}
