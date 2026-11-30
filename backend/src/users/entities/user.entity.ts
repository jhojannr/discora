import {
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';

@Entity({ name: 'users' })
export class User {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 320, nullable: true, unique: true })
    email!: string | null;

    @Column({ type: 'varchar', length: 255, nullable: true, select: false })
    @Exclude({ toPlainOnly: true })
    passwordHash!: string | null;

    @Column({ type: 'varchar', length: 120, nullable: true })
    displayName!: string | null;

    @Column({ type: 'varchar', length: 500, nullable: true })
    avatarUrl!: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    emailVerifiedAt!: Date | null;

    @Column({ type: 'boolean', default: true })
    isActive!: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt!: Date;

    @DeleteDateColumn({ type: 'timestamptz', nullable: true })
    deletedAt!: Date | null;
}
