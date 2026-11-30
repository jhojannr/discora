import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Artist } from '../../artists/entities/artist.entity';

@Entity({ name: 'masters' })
export class Master {
    @PrimaryGeneratedColumn('uuid') id!: string;
    @Column({ type: 'integer', unique: true }) discogsId!: number;
    @Column({ type: 'varchar', length: 255 }) title!: string;
    @Column({ type: 'integer', nullable: true }) year!: number | null;
    @Column({ type: 'varchar', length: 500, nullable: true }) uri!: string | null;
    @ManyToOne(() => Artist, { nullable: true, onDelete: 'SET NULL' }) artist!: Artist | null;
    @Column({ type: 'uuid', nullable: true }) artistId!: string | null;
    @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
    @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}
