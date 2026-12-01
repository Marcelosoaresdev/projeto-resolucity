import { describe, assert } from 'poku';
import { construirLinkConfirmacao } from '../utils/emailService.js';

await describe('Email Service - link de confirmacao usa a origem da requisicao', () => {
    const token = 'abc-123';

    assert.strictEqual(
        construirLinkConfirmacao('https://www.resolucity.com.br', token),
        'https://www.resolucity.com.br/api/auth/confirm/abc-123'
    );

    assert.strictEqual(
        construirLinkConfirmacao('http://localhost:3100', token),
        'http://localhost:3100/api/auth/confirm/abc-123'
    );
});

await describe('Email Service - sem origem, cai no BASE_URL do ambiente', () => {
    const link = construirLinkConfirmacao('', 'xyz');

    assert.ok(link.endsWith('/api/auth/confirm/xyz'), link);
    assert.ok(link.startsWith('http'), link);
});
