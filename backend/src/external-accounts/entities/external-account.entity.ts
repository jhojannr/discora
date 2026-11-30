import { Exclude } from 'class-transformer';
import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum ExternalAccountProvider {
    DISCOGS = 'DISCOGS',
    SPOTIFY = 'SPOTIFY',
    APPLE_MUSIC = 'APPLE_MUSIC',
}

@Entity({ name: 'external_accounts' })
@Index(['provider', 'providerUserId'], { unique: true })
export class ExternalAccount {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid' })
    userId!: string;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user!: User;

    @Column({ type: 'enum', enum: ExternalAccountProvider })
    provider!: ExternalAccountProvider;

    @Column({ type: 'varchar', length: 255 })
    providerUserId!: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    username!: string | null;

    @Exclude({ toPlainOnly: true })
    @Column({ type: 'text', nullable: true, select: false })
    accessToken!: string | null;

    @Exclude({ toPlainOnly: true })
    @Column({ type: 'text', nullable: true, select: false })
    refreshToken!: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    expiresAt!: Date | null;

    /** Última fecha date_added importada desde la colección de Discogs. */
    @Column({ type: 'timestamptz', nullable: true })
    collectionAddedCursor!: Date | null;

    /** Última reconciliación completa para detectar cambios en copias existentes. */
    @Column({ type: 'timestamptz', nullable: true })
    lastCollectionAuditAt!: Date | null;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt!: Date;
}
