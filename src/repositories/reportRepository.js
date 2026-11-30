import userRepository from './userRepository.js';
import reportFactory from '../factories/reportFactory.js';
import { query } from '../database/conexao.js';
import { withTransaction } from '../database/transacao.js';

// A transacao entra por injecao: nos testes ela e substituida por uma versao
// que nao abre conexao com o banco.
function createReportRepository(dbQuery = query, transacao = withTransaction) {
    return {

        async createReport(userId, categoria, tipo, endereco, descricao, latitude, longitude) {
            const reportData = reportFactory.create(categoria, {
                userId,
                tipo,
                endereco,
                descricao,
                latitude,
                longitude,
                categoria,
            }, null);

            // DBE2: a criacao do relato e uma transacao complexa.
            //
            // Antes eram duas queries soltas (INSERT e depois UPDATE do
            // protocolo): se a segunda falhasse, o relato ficava salvo sem
            // protocolo. Agora tudo acontece dentro de uma transacao, com a
            // stored procedure criar_relato (que valida categoria e tipo no
            // banco) e os triggers, que geram o protocolo, registram a
            // auditoria e atualizam os contadores.
            const newReport = await transacao(async (client) => {
                const resultado = await client.query(
                    'SELECT * FROM criar_relato($1, $2, $3, $4, $5, $6, $7)',
                    [
                        userId,
                        reportData.categoria,
                        reportData.tipo,
                        reportData.endereco,
                        reportData.descricao,
                        reportData.latitude,
                        reportData.longitude
                    ]
                );

                // O protocolo e gerado pelo trigger AFTER INSERT, entao a linha
                // precisa ser lida de novo dentro da mesma transacao.
                const relido = await client.query(
                    'SELECT * FROM reports WHERE id = $1',
                    [resultado.rows[0].id]
                );

                return relido.rows[0];
            });

            return {
                newReport,
                message: 'Relato criado com sucesso!'
            };
        },

        async listReports(page = 1, limit = 10) {
            const offset = (page - 1) * limit;
            const [{ rows: countRows }, { rows }] = await Promise.all([
                dbQuery('SELECT COUNT(*)::int AS total FROM reports'),
                dbQuery(
                    'SELECT * FROM reports ORDER BY id LIMIT $1 OFFSET $2',
                    [limit, offset]
                )
            ]);

            const total = countRows[0]?.total || 0;

            return {
                items: rows,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };
        },

        async listByUserId(userId, page = 1, limit = 10) {
            const offset = (page - 1) * limit;
            const [{ rows: countRows }, { rows }] = await Promise.all([
                dbQuery(
                    'SELECT COUNT(*)::int AS total FROM reports WHERE "userId" = $1',
                    [userId]
                ),
                dbQuery(`
                    SELECT r.*, u.nome, u.cpf, u.nascimento, u.telefone, u.email
                    FROM reports r LEFT JOIN users u ON u.id = r."userId"
                    WHERE r."userId" = $1 ORDER BY r.id LIMIT $2 OFFSET $3
                `, [userId, limit, offset])
            ]);

            const total = countRows[0]?.total || 0;

            return {
                items: rows,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };
        },

        async getStats(period, startDate, endDate) {
            const periodo = period || 'all';

            // DBE2: o resumo por categoria - e o filtro de periodo - sao
            // resolvidos no banco, pela stored function resumo_por_categoria.
            // Um intervalo "custom" invalido nao filtra nada, que e o mesmo
            // comportamento do filtro que era feito em JavaScript.
            let periodoSql = periodo;

            if (periodo === 'custom') {
                const inicioTs = startDate ? Date.parse(`${startDate}T00:00:00`) : NaN;
                const fimTs = endDate ? Date.parse(`${endDate}T23:59:59.999`) : NaN;

                if (Number.isNaN(inicioTs) || Number.isNaN(fimTs) || inicioTs > fimTs) {
                    periodoSql = 'all';
                }
            }

            const { rows: resumo } = await dbQuery(
                'SELECT categoria, total, resolvidos, pendentes, em_andamento FROM resumo_por_categoria($1, $2, $3)',
                [periodoSql, startDate || null, endDate || null]
            );

            const porCategoria = {};
            const resolvidosPorCategoria = {};
            const pendentesPorCategoria = {};
            const emAndamentoPorCategoria = {};

            let total = 0;
            let resolvidos = 0;
            let pendentes = 0;
            let emAndamento = 0;

            resumo.forEach(r => {
                const categoria = r.categoria;

                porCategoria[categoria] = Number(r.total);
                total += Number(r.total);

                if (Number(r.resolvidos) > 0) {
                    resolvidosPorCategoria[categoria] = Number(r.resolvidos);
                    resolvidos += Number(r.resolvidos);
                }

                if (Number(r.pendentes) > 0) {
                    pendentesPorCategoria[categoria] = Number(r.pendentes);
                    pendentes += Number(r.pendentes);
                }

                if (Number(r.em_andamento) > 0) {
                    emAndamentoPorCategoria[categoria] = Number(r.em_andamento);
                    emAndamento += Number(r.em_andamento);
                }
            });

            // O bairro vem do endereco em texto livre e a evolucao mensal e um
            // recorte por mes: os dois continuam em JavaScript.
            const result = await dbQuery(
                'SELECT * FROM reports ORDER BY id'
            );

            let reports = result.rows;

            // Filtro por período
            if (period && period !== 'all') {
                const now = new Date();
                let start;

                if (period === '7d') {
                    start = new Date(
                        now.getTime() - 7 * 24 * 60 * 60 * 1000
                    );
                } else if (period === '30d') {
                    start = new Date(
                        now.getTime() - 30 * 24 * 60 * 60 * 1000
                    );
                } else if (period === 'ano') {
                    start = new Date(now.getFullYear(), 0, 1);
                } else if (period === 'custom' && startDate && endDate) {
                    const startTimestamp = Date.parse(`${startDate}T00:00:00`);
                    const endTimestamp = Date.parse(`${endDate}T23:59:59.999`);

                    if (!Number.isNaN(startTimestamp) && !Number.isNaN(endTimestamp) && startTimestamp <= endTimestamp) {
                        reports = reports.filter(r => {
                            const created = new Date(r.criadoEm).getTime();
                            return created >= startTimestamp && created <= endTimestamp;
                        });
                    }
                }

                if (period !== 'custom') {
                    start.setHours(0, 0, 0, 0);

                    reports = reports.filter(
                        r => new Date(r.criadoEm) >= start
                    );
                }
            }

            // Por bairro
            const porBairro = {};

            reports.forEach(r => {
                const bairro = extractBairro(r.endereco);

                porBairro[bairro] =
                    (porBairro[bairro] || 0) + 1;
            });

            // Por mês
            const porMes = {};
            const resolvidosPorMes = {};

            const now = new Date();

            for (let i = 11; i >= 0; i--) {
                const d = new Date(
                    now.getFullYear(),
                    now.getMonth() - i,
                    1
                );

                const key = `${d.getFullYear()}-${String(
                    d.getMonth() + 1
                ).padStart(2, '0')}`;

                porMes[key] = 0;
                resolvidosPorMes[key] = 0;
            }

            reports.forEach(r => {
                const created = new Date(r.criadoEm);

                const key = `${created.getFullYear()}-${String(
                    created.getMonth() + 1
                ).padStart(2, '0')}`;

                if (porMes[key] !== undefined) {
                    porMes[key]++;
                }

                if (
                    r.status === 'resolvido' &&
                    resolvidosPorMes[key] !== undefined
                ) {
                    resolvidosPorMes[key]++;
                }
            });

            return {
                total,
                resolvidos,
                pendentes,
                emAndamento,
                porCategoria,
                resolvidosPorCategoria,
                pendentesPorCategoria,
                emAndamentoPorCategoria,
                porBairro,
                porMes,
                resolvidosPorMes
            };
        },

        async updateReport(id, userId, updates) {
            const existing = await dbQuery(
                `SELECT id FROM reports
                 WHERE id = $1 AND "userId" = $2`,
                [id, userId]
            );

            if (existing.rows.length === 0) {
                return {
                    success: false,
                    message: 'Relato não encontrado ou você não tem permissão.'
                };
            }

            const allowedFields = [
                'categoria',
                'tipo',
                'endereco',
                'descricao',
                'latitude',
                'longitude',
                'status'
            ];

            const fields = allowedFields.filter(
                field => updates[field] !== undefined
            );

            if (fields.length === 0) {
                return {
                    success: false,
                    message: 'Nenhum campo válido para atualização.'
                };
            }

            const setClause = fields
                .map((field, index) => `"${field}" = $${index + 1}`)
                .join(', ');

            const values = fields.map(field => updates[field]);
            values.push(id, userId);

            const result = await dbQuery(
                `UPDATE reports
                 SET ${setClause}
                 WHERE id = $${fields.length + 1}
                 AND "userId" = $${fields.length + 2}
                 RETURNING *`,
                values
            );

            if (result.rows.length === 0) {
                return {
                    success: false,
                    message: 'Relato não encontrado ou você não tem permissão.'
                };
            }

            return {
                success: true,
                report: result.rows[0],
                message: 'Relato atualizado com sucesso!'
            };
        },

        async deleteReport(id, userId) {
            const result = await dbQuery(`
                DELETE FROM reports
                WHERE id = $1 AND "userId" = $2
                RETURNING id
            `, [id, userId]);

            if (result.rows.length === 0) {
                return {
                    success: false,
                    message: 'Relato não encontrado ou você não tem permissão para excluí-lo.'
                };
            }

            return {
                success: true,
                message: 'Relato excluído com sucesso.'
            };
        }
    };
}

// Função auxiliar para extrair bairro do endereço
function extractBairro(endereco) {
    if (!endereco) return 'Outros';

    const parts = endereco
        .split(',')
        .map(p => p.trim());

    const normalized = parts.map(p =>
        p.replace(/\s+-\s+[A-Za-zÀ-ÿ\s]+$/, '').trim()
    );

    // Formato completo: Rua X, numero, bairro, cidade, estado
    if (normalized.length >= 4 && /^\d+\s*[A-Za-z]?$/.test(normalized[1])) {
        const bairro = normalized[2];
        if (bairro && bairro.length < 30) return bairro;
    }

    // Formato curto: Rua X, bairro, cidade, estado
    if (normalized.length >= 3) {
        const bairro = normalized[1];
        if (
            bairro &&
            bairro.length < 30 &&
            !/^\d+\s*[A-Za-z]?$/.test(bairro)
        ) {
            return bairro;
        }
    }

    // Formato com bairro indicado no final do texto
    const match = endereco.match(/,\s*([^,]+?)\s*-\s*[^,]+$/);
    if (match?.[1]) {
        const bairro = match[1].trim();
        if (bairro && bairro.length < 30 && !/\d{5,}/.test(bairro)) return bairro;
    }

    return 'Outros';
}

const reportRepository = createReportRepository();

export { createReportRepository };
export default reportRepository;
