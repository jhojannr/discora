import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'artists' })
export class Artist {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'integer', unique: true })
    discogsId!: number;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    realName!: string | null;

    @Column({ type: 'text', nullable: true })
    profile!: string | null;

    @Column({ type: 'varchar', length: 500, nullable: true })
    uri!: string | null;

    @Column({ type: 'varchar', length: 500, nullable: true })
    imageUrl!: string | null;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt!: Date;
}
