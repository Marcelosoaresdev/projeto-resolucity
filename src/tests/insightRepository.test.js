import { describe, assert } from 'poku';
import { createInsightRepository } from '../repositories/insightRepository.js';

await describe('Insight Repository - categoriasSemRelato', async () => {
    const fakeQuery = async () => ({
        rows: [{ nome: 'Ciclismo', descricao: 'Ciclofaixas' }]
    });

    const repository = createInsightRepository(fakeQuery);
    const resultado = await repository.categoriasSemRelato();

    assert.strictEqual(resultado.length, 1);
    assert.strictEqual(resultado[0].nome, 'Ciclismo');
});

await describe('Insight Repository - rankingCategorias', async () => {
    const fakeQuery = async () => ({
        rows: [{
            categoria: 'Infraestrutura',
            total: 5,
            resolvidos: 2,
            taxa_resolucao: 40,
            posicao: 1
        }]
    });

    const repository = createInsightRepository(fakeQuery);
    const resultado = await repository.rankingCategorias();

    assert.strictEqual(resultado[0].posicao, 1);
    assert.strictEqual(resultado[0].taxa_resolucao, 40);
});

await describe('Insight Repository - backlogAntigo', async () => {
    const fakeQuery = async (sql, params) => ({
        rows: [{
            id: 3,
            protocolo: 'RC-3-1',
            categoria: 'Infraestrutura',
            criadoEm: '2026-01-01T00:00:00.000Z',
            dias_abertos: 30,
            cidadao: 'João'
        }]
    });

    const repository = createInsightRepository(fakeQuery);
    const resultado = await repository.backlogAntigo(15);

    assert.strictEqual(resultado.length, 1);
    assert.strictEqual(resultado[0].dias_abertos, 30);
});

await describe('Insight Repository - as consultas usam SQL complexo', async () => {
    const executadas = [];

    const fakeQuery = async (sql) => {
        executadas.push(sql);
        return { rows: [] };
    };

    const repository = createInsightRepository(fakeQuery);

    await repository.categoriasSemRelato();
    await repository.backlogAntigo(15);
    await repository.rankingCategorias();
    await repository.usuariosSemRelato();
    await repository.categoriasOrfas();

    // Anti-join com subconsulta
    assert.ok(executadas[0].includes('NOT EXISTS'));
    // Juncao entre tabelas relacionadas
    assert.ok(executadas[1].includes('JOIN users'));
    // Window function sobre subconsulta no FROM
    assert.ok(executadas[2].includes('RANK() OVER'));
    // Subconsulta escalar correlacionada
    assert.ok(executadas[3].includes('(SELECT COUNT(*)'));
    assert.ok(executadas[4].includes('NOT EXISTS'));
});
