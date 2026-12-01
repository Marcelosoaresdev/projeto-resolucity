// Demo da camada de banco (DBE2) - para usar na apresentacao.
//
//   npm run dbe2:demo
//
// Mostra, em tres blocos:
//   1. os objetos que existem no banco (functions, procedures e triggers)
//   2. a transacao: um relato criado DENTRO de uma transacao que e revertida
//   3. as consultas complexas, com o resultado real
//
// Nada sobra no banco: o bloco 2 e revertido com ROLLBACK.

import 'dotenv/config';
import { pool, query } from '../conexao.js';

const linha = (titulo) => console.log(`\n${'='.repeat(72)}\n  ${titulo}\n${'='.repeat(72)}`);

async function blocoObjetos() {
    linha('1. O QUE EXISTE NO BANCO (functions, procedures e triggers)');

    const f = await query(`
        SELECT p.proname AS nome,
               CASE p.prokind WHEN 'f' THEN 'function' WHEN 'p' THEN 'procedure' END AS tipo
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
        ORDER BY p.prokind DESC, p.proname
    `);

    console.log('\n  FUNCTIONS / PROCEDURES');
    f.rows.forEach(r => console.log(`    ${r.tipo.padEnd(10)} ${r.nome}()`));

    const t = await query(`
        SELECT tgname AS nome, tgrelid::regclass AS tabela,
               CASE WHEN tgtype & 2 > 0 THEN 'BEFORE' ELSE 'AFTER' END AS momento
        FROM pg_trigger
        WHERE NOT tgisinternal
        ORDER BY tgname
    `);

    console.log('\n  TRIGGERS');
    t.rows.forEach(r => console.log(`    ${r.momento.padEnd(7)} ${r.nome.padEnd(30)} em ${r.tabela}`));

    const tabelas = await query(`
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name IN ('report_events', 'category_stats')
        ORDER BY table_name
    `);

    console.log('\n  TABELAS CRIADAS PARA O DBE2');
    tabelas.rows.forEach(r => console.log(`    ${r.table_name}`));
}

async function blocoTransacao() {
    linha('2. TRANSACAO: criar um relato e desfazer tudo');

    const antes = await query('SELECT count(*)::int AS n FROM reports');
    console.log(`\n  Relatos no banco ANTES:            ${antes.rows[0].n}`);

    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('  BEGIN  -> transacao aberta');

        const criado = await client.query(
            `SELECT * FROM criar_relato($1, $2, $3, $4, $5, $6, $7)`,
            [2, 'Infraestrutura', 'Buraco', 'Rua Demonstracao, 123 - Centro, Volta Redonda',
             'Relato de demonstracao (sera revertido)', -22.52, -44.08]
        );
        const id = criado.rows[0].id;
        console.log(`  criar_relato() -> relato criado, id ${id}`);

        const lido = await client.query('SELECT * FROM reports WHERE id = $1', [id]);
        console.log(`  protocolo gerado pelo TRIGGER:     ${lido.rows[0].protocolo}`);
        console.log('                                    (o Node nao gera protocolo: quem gera e o trigger AFTER INSERT)');

        const evento = await client.query(
            'SELECT event_type, status_novo FROM report_events WHERE report_id = $1', [id]
        );
        console.log(`  auditoria gravada pelo TRIGGER:     ${JSON.stringify(evento.rows[0])}`);

        const contador = await client.query(
            "SELECT * FROM category_stats WHERE categoria = 'Infraestrutura'"
        );
        console.log(`  contador atualizado pelo TRIGGER:  ${contador.rows[0].total} em Infraestrutura`);

        await client.query('ROLLBACK');
        console.log('  ROLLBACK -> tudo desfeito');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('  Erro na demonstracao:', error.message);
    } finally {
        client.release();
    }

    const depois = await query('SELECT count(*)::int AS n FROM reports');
    console.log(`\n  Relatos no banco DEPOIS do rollback: ${depois.rows[0].n}  (nada persistiu)`);
}

async function blocoConsultas() {
    linha('3. CONSULTAS COMPLEXAS (o resultado real, no banco de producao)');

    const semRelato = await query(`
        SELECT c.nome
        FROM categories c
        WHERE NOT EXISTS (SELECT 1 FROM reports r WHERE r.categoria = c.nome)
        ORDER BY c.nome
    `);
    console.log(`\n  Categorias do catalogo que NUNCA receberam relato  [NOT EXISTS]`);
    console.log(`    ${semRelato.rows.length} de 16: ${semRelato.rows.map(r => r.nome).join(', ')}`);

    const ranking = await query(`
        WITH por_categoria AS (
            SELECT categoria, COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE status = 'resolvido') AS resolvidos
            FROM reports GROUP BY categoria
        ), com_taxa AS (
            SELECT categoria, total, resolvidos,
                   ROUND(100.0 * resolvidos / NULLIF(total, 0), 1) AS taxa
            FROM por_categoria
        )
        SELECT categoria, total, taxa,
               RANK() OVER (ORDER BY taxa DESC NULLS LAST, total DESC) AS posicao
        FROM com_taxa ORDER BY posicao LIMIT 5
    `);
    console.log('\n  Ranking das categorias por taxa de resolucao  [window function RANK]');
    ranking.rows.forEach(r => console.log(`    ${String(r.posicao).padStart(2)}. ${r.categoria.padEnd(24)} ${r.total} relatos, ${r.taxa}%`));

    const orfas = await query(`
        SELECT r.categoria, COUNT(*) AS ocorrencias
        FROM reports r
        WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.nome = r.categoria)
        GROUP BY r.categoria ORDER BY ocorrencias DESC
    `);
    console.log('\n  Categorias nos relatos que NAO estao no catalogo  [passivo de dado]');
    orfas.rows.forEach(r => console.log(`    ${r.categoria.padEnd(24)} ${r.ocorrencias} ocorrencias`));

    const backlog = await query(`
        SELECT r.protocolo, r.categoria,
               (CURRENT_DATE - r."criadoEm"::date) AS dias_abertos
        FROM reports r JOIN users u ON u.id = r."userId"
        WHERE r.status = 'pendente' AND r."criadoEm" < now() - INTERVAL '15 days'
        ORDER BY r."criadoEm" LIMIT 3
    `);
    console.log('\n  Backlog: pendentes ha mais de 15 dias  [JOIN reports x users]');
    backlog.rows.forEach(r => console.log(`    ${r.protocolo.padEnd(24)} ${r.categoria.padEnd(22)} ${r.dias_abertos} dias`));
}

(async () => {
    await query('SELECT 1');

    await blocoObjetos();
    await blocoTransacao();
    await blocoConsultas();

    console.log('\n  Para ver o mesmo resultado pela API: GET /api/dashboard/insights\n');
    await pool.end();
})().catch(error => {
    console.error('Erro na demonstracao:', error.message);
    process.exit(1);
});
