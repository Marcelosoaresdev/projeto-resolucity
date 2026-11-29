// Popula a tabela de categorias.
//
// Uso: npm run seed
//
// A operacao e idempotente: categories.nome e UNIQUE e o seed faz
// upsert, entao rodar varias vezes apenas atualiza os registros.

import 'dotenv/config';
import { pool, initializeDatabase } from './conexao.js';
import { CATEGORIAS } from '../data/categorias.js';

async function seed() {
    await initializeDatabase();

    for (const categoria of CATEGORIAS) {
        await pool.query(
            `INSERT INTO categories (nome, descricao, tipos)
             VALUES ($1, $2, $3::jsonb)
             ON CONFLICT (nome) DO UPDATE
             SET descricao = EXCLUDED.descricao,
                 tipos = EXCLUDED.tipos`,
            [categoria.nome, categoria.descricao, JSON.stringify(categoria.tipos)]
        );
    }

    console.log(`${CATEGORIAS.length} categorias populadas.`);

    await pool.end();
}

seed().catch(error => {
    console.error('Erro ao popular as categorias:', error);
    process.exit(1);
});
