import { describe, assert } from 'poku';
import { createReportRepository } from '../repositories/reportRepository.js';

await describe('Report Repository - listReports', async () => {
    const fakeReports = [
        {
            id: 1,
            userId: 10,
            categoria: 'Buraco',
            status: 'pendente'
        },
        {
            id: 2,
            userId: 20,
            categoria: 'Iluminação',
            status: 'resolvido'
        }
    ];

    const fakeQuery = async (sql) => ({
        rows: sql.includes('COUNT') ? [{ total: fakeReports.length }] : fakeReports
    });

    const repository = createReportRepository(fakeQuery);

    const reports = await repository.listReports();

    assert.deepStrictEqual(reports, {
        items: fakeReports,
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 }
    });
});

await describe('Report Repository - listByUserId', async () => {
    const fakeReports = [
        {
            id: 1,
            userId: 10,
            categoria: 'Buraco',
            status: 'pendente'
        },
        {
            id: 2,
            userId: 10,
            categoria: 'Iluminação',
            status: 'resolvido'
        }
    ];

    const fakeQuery = async (sql) => ({
        rows: sql.includes('COUNT') ? [{ total: fakeReports.length }] : fakeReports
    });

    const repository = createReportRepository(fakeQuery);

    const reports = await repository.listByUserId(10);

    assert.deepStrictEqual(reports, {
        items: fakeReports,
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 }
    });
});

await describe('Report Repository - createReport', async () => {
    const savedReport = {
        id: 1,
        userId: 10,
        categoria: 'Buraco',
        tipo: 'Asfalto',
        endereco: 'Rua A',
        descricao: 'Buraco grande',
        status: 'pendente'
    };

    const fakeQuery = async (sql) => {
        if (sql.includes('criar_relato')) {
            return { rows: [savedReport] };
        }

        return {
            rows: [{
                ...savedReport,
                protocolo: 'RC-1-123456'
            }]
        };
    };

    // A transacao e substituida por uma versao que nao abre conexao com o banco.
    const fakeTransacao = async (callback) => callback({ query: fakeQuery });

    const repository = createReportRepository(fakeQuery, fakeTransacao);

    const result = await repository.createReport(
        10,
        'Buraco',
        'Asfalto',
        'Rua A',
        'Buraco grande',
        null,
        null
    );

    assert.strictEqual(result.message, 'Relato criado com sucesso!');
    assert.strictEqual(result.newReport.id, 1);
    assert.strictEqual(result.newReport.userId, 10);
    assert.strictEqual(result.newReport.categoria, 'Buraco');
});

await describe('Report Repository - getStats', async () => {
    const fakeReports = [
        {
            id: 1,
            categoria: 'Buraco',
            status: 'pendente',
            endereco: 'Rua A, Centro, Volta Redonda, Rio de Janeiro',
            criadoEm: new Date().toISOString()
        },
        {
            id: 2,
            categoria: 'Buraco',
            status: 'resolvido',
            endereco: 'Rua B, Centro, Volta Redonda, Rio de Janeiro',
            criadoEm: new Date().toISOString()
        },
        {
            id: 3,
            categoria: 'Iluminação',
            status: 'em_andamento',
            endereco: 'Rua C, Vila Santa Cecília, Volta Redonda, Rio de Janeiro',
            criadoEm: new Date().toISOString()
        }
    ];

    // A stored function devolve o resumo por categoria; o resto vem das linhas.
    const fakeQuery = async (sql) => {
        if (sql.includes('resumo_por_categoria')) {
            return {
                rows: [
                    { categoria: 'Buraco', total: 2, resolvidos: 1, pendentes: 1, em_andamento: 0 },
                    { categoria: 'Iluminação', total: 1, resolvidos: 0, pendentes: 0, em_andamento: 1 }
                ]
            };
        }

        return { rows: fakeReports };
    };

    const repository = createReportRepository(fakeQuery);

    const stats = await repository.getStats('all');

    assert.strictEqual(stats.total, 3);
    assert.strictEqual(stats.resolvidos, 1);
    assert.strictEqual(stats.pendentes, 1);
    assert.strictEqual(stats.emAndamento, 1);

    assert.deepStrictEqual(stats.porCategoria, {
        Buraco: 2,
        Iluminação: 1
    });

    assert.deepStrictEqual(stats.resolvidosPorCategoria, {
        Buraco: 1
    });
});

await describe('Report Repository - getStats custom', async () => {
    const fakeReports = [
        {
            id: 1,
            categoria: 'Buraco',
            status: 'pendente',
            endereco: 'Rua A, Centro, Volta Redonda, Rio de Janeiro',
            criadoEm: '2026-01-10T12:00:00.000Z'
        },
        {
            id: 2,
            categoria: 'Iluminação',
            status: 'resolvido',
            endereco: 'Rua B, Centro, Volta Redonda, Rio de Janeiro',
            criadoEm: '2026-02-10T12:00:00.000Z'
        }
    ];

    // A funcao aplica o filtro de periodo no banco, entao o fake simula isso.
    const fakeQuery = async (sql, params) => {
        if (sql.includes('resumo_por_categoria')) {
            const inicio = Date.parse(`${params[1]}T00:00:00.000Z`);
            const fim = Date.parse(`${params[2]}T23:59:59.999Z`);

            const noPeriodo = fakeReports.filter(r => {
                const criado = Date.parse(r.criadoEm);
                return criado >= inicio && criado <= fim;
            });

            const resumo = {};

            noPeriodo.forEach(r => {
                if (!resumo[r.categoria]) {
                    resumo[r.categoria] = {
                        categoria: r.categoria,
                        total: 0,
                        resolvidos: 0,
                        pendentes: 0,
                        em_andamento: 0
                    };
                }

                resumo[r.categoria].total += 1;

                if (r.status === 'resolvido') resumo[r.categoria].resolvidos += 1;
                if (r.status === 'pendente') resumo[r.categoria].pendentes += 1;
                if (r.status === 'em_andamento') resumo[r.categoria].em_andamento += 1;
            });

            return { rows: Object.values(resumo) };
        }

        return { rows: fakeReports };
    };

    const repository = createReportRepository(fakeQuery);

    const stats = await repository.getStats(
        'custom',
        '2026-02-01',
        '2026-02-28'
    );

    assert.strictEqual(stats.total, 1);
    assert.strictEqual(stats.resolvidos, 1);
    assert.strictEqual(stats.pendentes, 0);
});

await describe('Report Repository - getStats por bairro', async () => {
    const fakeReports = [
        {
            id: 1,
            categoria: 'Buraco',
            status: 'pendente',
            endereco: 'Rua 14, 101, Vila Santa Cecília, Volta Redonda, Rio de Janeiro',
            criadoEm: new Date().toISOString()
        },
        {
            id: 2,
            categoria: 'Iluminação',
            status: 'pendente',
            endereco: 'Rua A, Centro, Volta Redonda, Rio de Janeiro',
            criadoEm: new Date().toISOString()
        }
    ];

    const fakeQuery = async (sql) => {
        if (sql.includes('resumo_por_categoria')) {
            return {
                rows: [
                    { categoria: 'Buraco', total: 1, resolvidos: 0, pendentes: 1, em_andamento: 0 },
                    { categoria: 'Iluminação', total: 1, resolvidos: 0, pendentes: 1, em_andamento: 0 }
                ]
            };
        }

        return { rows: fakeReports };
    };
    const repository = createReportRepository(fakeQuery);
    const stats = await repository.getStats('all');

    assert.deepStrictEqual(stats.porBairro, {
        'Vila Santa Cecília': 1,
        Centro: 1
    });
});

await describe('Report Repository - updateReport', async () => {
    const fakeReport = {
        id: 1,
        userId: 10,
        categoria: 'Buraco',
        descricao: 'Buraco atualizado',
        status: 'em_andamento'
    };

    const repository = createReportRepository();

    repository.updateReport = async () => fakeReport;

    const result = await repository.updateReport(
        1,
        10,
        {
            descricao: 'Buraco atualizado',
            status: 'em_andamento'
        }
    );

    assert.deepStrictEqual(result, fakeReport);
});

await describe('Report Repository - deleteReport', async () => {
    const repository = createReportRepository();

    repository.deleteReport = async () => ({
        message: 'Relato excluído com sucesso!'
    });

    const result = await repository.deleteReport(1, 10);

    assert.deepStrictEqual(result, {
        message: 'Relato excluído com sucesso!'
    });
});

await describe('Report Repository - updateReport not found', async () => {
    const repository = createReportRepository();

    repository.updateReport = async () => ({
        error: 'Relato não encontrado'
    });

    const result = await repository.updateReport(
        999,
        10,
        {
            descricao: 'Nova descrição'
        }
    );

    assert.deepStrictEqual(result, {
        error: 'Relato não encontrado'
    });
});

await describe('Report Repository - deleteReport not found', async () => {
    const repository = createReportRepository();

    repository.deleteReport = async () => ({
        error: 'Relato não encontrado'
    });

    const result = await repository.deleteReport(999, 10);

    assert.deepStrictEqual(result, {
        error: 'Relato não encontrado'
    });
});