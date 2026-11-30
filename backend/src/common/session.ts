import * as crypto from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';

const secret = (): string => {
    const configured = process.env.SESSION_SECRET;
    if (configured && (process.env.NODE_ENV !== 'production' || configured.length >= 32)) return configured;
    if (process.env.NODE_ENV === 'production') {
        throw new Error('SESSION_SECRET debe tener al menos 32 caracteres en producción');
    }
    return 'discora-development-only-session-secret';
};

export const createSession = (userId: string): string => {
    if (!userId) throw new Error('No se puede crear una sesión sin userId');
    const signature = crypto.createHmac('sha256', secret()).update(userId).digest('hex');
    return `${userId}.${signature}`;
};

export const readSession = (value?: string): string | null => {
    if (!value) return null;
    const separator = value.lastIndexOf('.');
    if (separator <= 0) return null;
    const userId = value.slice(0, separator);
    const signature = value.slice(separator + 1);
    if (!/^[a-f\d]{64}$/i.test(signature)) return null;

    const expected = crypto.createHmac('sha256', secret()).update(userId).digest();
    const supplied = Buffer.from(signature, 'hex');
    return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected) ? userId : null;
};

export const readSessionCookie = (cookieHeader?: string): string | null => {
    const value = cookieHeader
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith('discora_session='))
        ?.slice('discora_session='.length);
    if (!value) return null;
    try {
        return readSession(decodeURIComponent(value));
    } catch {
        return null;
    }
};

export const requireSessionUser = (cookieHeader?: string): string => {
    const userId = readSessionCookie(cookieHeader);
    if (!userId) throw new UnauthorizedException('Sesión de Discora no válida');
    return userId;
};
