import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Release } from '../../releases/entities/release.entity';
import { User } from '../../users/entities/user.entity';
export enum ConditionGrade { MINT = 'MINT', NM = 'NM', VG_PLUS = 'VG+', VG = 'VG', G_PLUS = 'G+', G = 'G', FAIR = 'FAIR', POOR = 'POOR' }
export enum CollectionItemStatus { OWNED = 'OWNED', FOR_SALE = 'FOR_SALE', FOR_TRADE = 'FOR_TRADE', SOLD = 'SOLD' }
export enum SealedStatus { SEALED = 'SEALED', OPENED = 'OPENED', RESEALED = 'RESEALED', UNKNOWN = 'UNKNOWN' }
@Entity({ name: 'collection_items' })
export class CollectionItem {
    @PrimaryGeneratedColumn('uuid') id!: string;
    @Column({ type: 'uuid' }) userId!: string;
    @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user!: User;
    @Column({ type: 'uuid' }) releaseId!: string;
    @ManyToOne(() => Release, { onDelete: 'RESTRICT' }) @JoinColumn({ name: 'releaseId' }) release!: Release;
    @Column({ type: 'bigint', nullable: true }) discogsInstanceId!: number | null;
    @Column({ type: 'integer', nullable: true }) discogsFolderId!: number | null;
    @Column({ type: 'smallint', nullable: true }) discogsRating!: number | null;
    @Column({ type: 'text', nullable: true }) discogsNotes!: string | null;
    @Column({ type: 'enum', enum: ConditionGrade, default: ConditionGrade.VG_PLUS }) mediaCondition!: ConditionGrade;
    @Column({ type: 'enum', enum: ConditionGrade, default: ConditionGrade.VG_PLUS }) sleeveCondition!: ConditionGrade;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) purchasePrice!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) shippingCost!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) taxes!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) customsFees!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) additionalCosts!: string | null;
    @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }) currentValue!: string | null;
    @Column({ type: 'varchar', length: 3, default: 'COP' }) purchaseCurrency!: string;
    @Column({ type: 'varchar', length: 3, default: 'COP' }) valueCurrency!: string;
    @Column({ type: 'date', nullable: true }) purchaseDate!: string | null;
    @Column({ type: 'varchar', length: 255, nullable: true }) purchaseLocation!: string | null;
    @Column({ type: 'text', nullable: true }) notes!: string | null;
    @Column({ type: 'enum', enum: CollectionItemStatus, default: CollectionItemStatus.OWNED }) status!: CollectionItemStatus;
    @Column({ type: 'enum', enum: SealedStatus, default: SealedStatus.UNKNOWN }) sealedStatus!: SealedStatus;
    @Column({ type: 'boolean', default: false }) isFavorite!: boolean;
    @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
    @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}
