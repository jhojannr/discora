import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { ExternalAccountsModule } from './external-accounts/external-accounts.module';
import { ArtistsModule } from './artists/artists.module';
import { MastersModule } from './masters/masters.module';
import { ReleasesModule } from './releases/releases.module';
import { CollectionModule } from './collection/collection.module';
import { DiscogsModule } from './discogs/discogs.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                const requiredProductionSettings = ['DATABASE_HOST', 'DATABASE_NAME', 'DATABASE_USER', 'DATABASE_PASSWORD'];
                if (configService.get<string>('NODE_ENV') === 'production') {
                    const missing = requiredProductionSettings.filter((key) => !configService.get<string>(key));
                    if (missing.length) throw new Error(`Faltan variables de base de datos: ${missing.join(', ')}`);
                }
                const port = Number(configService.get<string>('DATABASE_PORT', '5432'));
                if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DATABASE_PORT debe ser un puerto válido');
                return {
                    type: 'postgres' as const,
                    host: configService.get<string>('DATABASE_HOST', 'localhost'),
                    port,
                    database: configService.get<string>('DATABASE_NAME', 'discora'),
                    username: configService.get<string>('DATABASE_USER', 'discora'),
                    password: configService.get<string>('DATABASE_PASSWORD', 'discora'),
                    autoLoadEntities: true,
                    // Database changes are applied only through the checked-in TypeORM migrations.
                    synchronize: false,
                };
            },
        }),
        UsersModule,
        ExternalAccountsModule,
        ArtistsModule,
        MastersModule,
        ReleasesModule,
        CollectionModule,
        DiscogsModule,
    ],
})
export class AppModule {}
