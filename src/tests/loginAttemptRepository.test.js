import { describe, assert } from 'poku';
import { createLoginAttemptRepository } from '../repositories/loginAttemptRepository.js';

await describe('Login Attempt Repository - registrar usa a procedure do banco', async () => {
    let sqlExecutada = null;
    let parametros = null;

    const fakeQuery = async (sql, params) => {
        sqlExecutada = sql;
        parametros = params;

        return {
            rows: [{
                email: params[0],
                failed_attempts: 3,
                locked_until: null,
                bloqueado: false
            }]
        };
    };

    const repository = createLoginAttemptRepository(fakeQuery);
    const resultado = await repository.registrar('joao@email.com', false);

    assert.ok(sqlExecutada.includes('registrar_tentativa_login'));
    assert.deepStrictEqual(parametros, ['joao@email.com', false]);
    assert.strictEqual(resultado.failed_attempts, 3);
});

await describe('Login Attempt Repository - bloqueio', async () => {
    let sqlExecutada = null;

    const fakeQuery = async (sql) => {
        sqlExecutada = sql;

        return {
            rows: [{
                email: 'joao@email.com',
                bloqueado: true,
                locked_until: '2026-01-01T00:00:00.000Z',
                minutos_restantes: 12
            }]
        };
    };

    const repository = createLoginAttemptRepository(fakeQuery);
    const resultado = await repository.bloqueio('joao@email.com');

    assert.ok(sqlExecutada.includes('conta_bloqueada'));
    assert.strictEqual(resultado.bloqueado, true);
    assert.strictEqual(resultado.minutos_restantes, 12);
});

await describe('Login Attempt Repository - conta sem registro', async () => {
    const fakeQuery = async () => ({ rows: [] });

    const repository = createLoginAttemptRepository(fakeQuery);
    const resultado = await repository.bloqueio('ninguem@email.com');

    assert.strictEqual(resultado.bloqueado, false);
    assert.strictEqual(resultado.minutos_restantes, 0);
});
