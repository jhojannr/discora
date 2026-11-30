import { createSession, readSession, readSessionCookie, requireSessionUser } from './session';

describe('Discora session', () => {
    it('creates and validates an owned session token', () => {
        const token = createSession('user-123');
        expect(token).toEqual(expect.any(String));
        expect(readSession(token)).toBe('user-123');
        expect(readSession(`${token}tampered`)).toBeNull();
    });

    it('reads only a valid session cookie and rejects malformed signatures', () => {
        const token = createSession('user-123');
        expect(readSessionCookie(`other=value; discora_session=${encodeURIComponent(token)}`)).toBe('user-123');
        expect(readSessionCookie('discora_session=%E0%A4%A')).toBeNull();
        expect(readSession('user-123.🔥')).toBeNull();
        expect(() => requireSessionUser()).toThrow('Sesión de Discora no válida');
    });

    it('requires a strong configured secret in production', () => {
        const priorEnvironment = process.env.NODE_ENV;
        const priorSecret = process.env.SESSION_SECRET;
        process.env.NODE_ENV = 'production';
        delete process.env.SESSION_SECRET;
        try {
            expect(() => createSession('user-123')).toThrow('SESSION_SECRET debe tener al menos 32 caracteres');
        } finally {
            if (priorEnvironment === undefined) delete process.env.NODE_ENV;
            else process.env.NODE_ENV = priorEnvironment;
            if (priorSecret === undefined) delete process.env.SESSION_SECRET;
            else process.env.SESSION_SECRET = priorSecret;
        }
    });
});
