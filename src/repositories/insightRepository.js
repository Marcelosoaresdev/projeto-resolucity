import { query } from '../database/conexao.js';

// Consultas complexas sobre as tabelas relacionadas (users, reports, categories).
//
// Cada consulta usa um recurso diferente do SQL: subconsulta anti-join (NOT
// EXISTS), subconsulta escalar correlacionada, subconsulta no FROM com window
// function, e agregacao com FILTER. E o que da para mostrar rodando.
function createInsightRepository(dbQuery = query) {
    return {

        // Categorias do catalogo que nunca receberam um relato.
        // Subconsulta anti-join: NOT EXISTS.
        async categoriasSemRelato() {
            const { rows } = await dbQuery(`
                SELECT c.nome, c.descricao
                FROM categories c
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM reports r
                    WHERE r.categoria = c.nome
                )
                ORDER BY c.nome
            `);

            return rows;
        },

        // Backlog: relatos pendentes ha mais de X dias, com o cidadao que os
        // protocolou. Juncao de duas tabelas com filtro de intervalo.
        async backlogAntigo(dias = 15) {
            const { rows } = await dbQuery(`
                SELECT r.id,
                       r.protocolo,
                       r.categoria,
                       r.tipo,
                       r."criadoEm",
                       (CURRENT_DATE - r."criadoEm"::date) AS dias_abertos,
                       u.nome AS cidadao,
                       u.email
                FROM reports r
                JOIN users u ON u.id = r."userId"
                WHERE r.status = 'pendente'
                  AND r."criadoEm" < now() - make_interval(days => $1::int)
                ORDER BY r."criadoEm"
            `, [dias]);

            return rows;
        },

        // Ranking das categorias por taxa de resolucao.
        // Subconsulta no FROM + window function (RANK).
        async rankingCategorias() {
            const { rows } = await dbQuery(`
                WITH por_categoria AS (
                    SELECT categoria,
                           COUNT(*) AS total,
                           COUNT(*) FILTER (WHERE status = 'resolvido') AS resolvidos
                    FROM reports
                    GROUP BY categoria
                ),
                com_taxa AS (
                    SELECT categoria,
                           total,
                           resolvidos,
                           ROUND(100.0 * resolvidos / NULLIF(total, 0), 1) AS taxa_resolucao
                    FROM por_categoria
                )
                SELECT categoria,
                       total,
                       resolvidos,
                       taxa_resolucao,
                       RANK() OVER (ORDER BY taxa_resolucao DESC NULLS LAST, total DESC) AS posicao
                FROM com_taxa
                ORDER BY posicao
            `);

            return rows;
        },

        // Usuarios cadastrados que nunca protocolaram um relato.
        // Subconsulta escalar correlacionada no SELECT + NOT EXISTS no WHERE.
        async usuariosSemRelato() {
            const { rows } = await dbQuery(`
                SELECT u.id,
                       u.nome,
                       u.email,
                       u.status,
                       u."createdAt",
                       (SELECT COUNT(*)
                        FROM reports r
                        WHERE r."userId" = u.id) AS total_relatos
                FROM users u
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM reports r2
                    WHERE r2."userId" = u.id
                )
                ORDER BY u."createdAt" DESC
            `);

            return rows;
        },

        // Categorias que existem nos relatos mas nao estao no catalogo.
        // E o passivo de dado: com o trigger de validacao, novos relatos com
        // essas categorias ja seriam recusados.
        async categoriasOrfas() {
            const { rows } = await dbQuery(`
                SELECT r.categoria,
                       (SELECT COUNT(*)
                        FROM reports r2
                        WHERE r2.categoria = r.categoria) AS ocorrencias
                FROM reports r
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM categories c
                    WHERE c.nome = r.categoria
                )
                GROUP BY r.categoria
                ORDER BY ocorrencias DESC
            `);

            return rows;
        },

        // Panorama do banco: tudo em uma unica consulta.
        async panorama() {
            const { rows } = await dbQuery(`
                SELECT
                    (SELECT COUNT(*) FROM reports) AS total_relatos,
                    (SELECT COUNT(*) FROM users) AS total_cidadãos,
                    (SELECT COUNT(*) FROM users WHERE status = 'ativo') AS contas_ativas,
                    (SELECT COUNT(*) FROM report_events) AS eventos_registrados,
                    (SELECT COUNT(*) FROM categories) AS categorias_catalogo,
                    (SELECT COUNT(DISTINCT r.categoria) FROM reports r) AS categorias_em_uso,
                    (SELECT COALESCE(SUM(cs.total), 0) FROM category_stats cs) AS total_contadores
            `);

            return rows[0];
        },

        // Historico de um relato: o que o trigger AFTER UPDATE registrou.
        async historico(reportId) {
            const { rows } = await dbQuery(`
                SELECT e.id,
                       e.event_type,
                       e.status_anterior,
                       e.status_novo,
                       e.criado_em,
                       u.nome AS responsavel
                FROM report_events e
                LEFT JOIN users u ON u.id = e.usuario_id
                WHERE e.report_id = $1
                ORDER BY e.id
            `, [reportId]);

            return rows;
        }
    };
}

const insightRepository = createInsightRepository();

export { createInsightRepository };
export default insightRepository;
