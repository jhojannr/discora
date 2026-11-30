import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Master } from '../../masters/entities/master.entity';
@Entity({ name: 'releases' })
export class Release {
    @PrimaryGeneratedColumn('uuid') id!: string;
    @Column({ type: 'integer', unique: true }) discogsId!: number;
    @Column({ type: 'varchar', length: 255 }) title!: string;
    @Column({ type: 'varchar', length: 120, nullable: true }) country!: string | null;
    @Column({ type: 'integer', nullable: true }) year!: number | null;
    @Column({ type: 'varchar', length: 120, default: 'Other' }) format!: string;
    @Column({ type: 'varchar', length: 255, nullable: true }) label!: string | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) artistName!: string | null;
    @Column({ type: 'integer', nullable: true }) artistDiscogsId!: number | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) catalogNumber!: string | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) barcode!: string | null;
    @Column({ type: 'jsonb', nullable: true }) tracklist!: Array<{ position?: string; title: string; duration?: string; type?: string }> | null;
    @Column({ type: 'text', array: true, default: () => 'ARRAY[]::text[]' }) genres!: string[];
    @Column({ type: 'text', array: true, default: () => 'ARRAY[]::text[]' }) styles!: string[];
    @Column({ type: 'jsonb', nullable: true }) formatDetails!: Array<{ name?: string; qty?: string; text?: string; descriptions?: string[] }> | null;
    @Column({ type: 'jsonb', nullable: true }) discogsIdentifiers!: Array<{ type?: string; value?: string; description?: string }> | null;
    @Column({ type: 'varchar', length: 500, nullable: true }) uri!: string | null;
    @Column({ type: 'varchar', length: 1000, nullable: true }) imageUrl!: string | null;
    @Column({ type: 'varchar', length: 1000, nullable: true }) artistImageUrl!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) marketValue!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) marketLow!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) marketMedian!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) marketHigh!: string | null;
    @Column({ type: 'varchar', length: 3, nullable: true }) marketCurrency!: string | null;
    @Column({ type: 'text', nullable: true }) matrixRunoutA!: string | null;
    @Column({ type: 'text', nullable: true }) matrixRunoutB!: string | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) masteringLab!: string | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) pressingPlant!: string | null;
    @Column({ type: 'timestamptz', nullable: true }) discogsSyncedAt!: Date | null;
    @Column({ type: 'timestamptz', nullable: true }) marketStatsSyncedAt!: Date | null;
    @ManyToOne(() => Master, { nullable: true, onDelete: 'SET NULL' }) master!: Master | null;
    @Column({ type: 'uuid', nullable: true }) masterId!: string | null;
    @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
    @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}
