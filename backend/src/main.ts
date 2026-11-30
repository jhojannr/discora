import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
    const app = await NestFactory.create(AppModule);
    const config = app.get(ConfigService);
    const sessionSecret = config.get<string>('SESSION_SECRET');
    if (config.get<string>('NODE_ENV') === 'production' && (!sessionSecret || sessionSecret.length < 32)) {
        throw new Error('SESSION_SECRET debe tener al menos 32 caracteres en producción');
    }

    app.enableShutdownHooks();
    const frontendUrl = configFrontendUrl(config);
    app.enableCors({ origin: frontendUrl.origin, credentials: true });
    app.setGlobalPrefix('api');
    app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            forbidNonWhitelisted: true,
        }),
    );

    const configService = app.get(ConfigService);
    const port = Number(configService.get<string>('PORT', '3000'));
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT debe ser un puerto válido');
    await app.listen(port);
}

function configFrontendUrl(config: ConfigService): URL {
    return new URL(config.get<string>('FRONTEND_URL', 'http://localhost:9000'));
}

void bootstrap().catch((error: unknown) => {
    console.error('[Discora] bootstrap:error', error);
    process.exitCode = 1;
});
