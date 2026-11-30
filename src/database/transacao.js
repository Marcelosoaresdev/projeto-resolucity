import { pool } from './conexao.js';

// Transacao explicita.
//
// O Pool entrega conexoes diferentes a cada query, entao um BEGIN/COMMIT
// solto no pool.query nao garantiria atomicidade: as queries cairiam em
// conexoes diferentes. E preciso pegar uma conexao do pool e usa-la ate o
// fim da transacao.
//
//   await withTransaction(async (client) => {
//       await client.query('...');
//       return resultado;
//   });
//
// Qualquer erro dentro do callback dispara o ROLLBACK.
export async function withTransaction(callback) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const resultado = await callback(client);

        await client.query('COMMIT');

        return resultado;
    } catch (error) {
        try {
            await client.query('ROLLBACK');
        } catch (rollbackError) {
            console.error('[transacao] falha ao reverter:', rollbackError?.message || rollbackError);
        }

        throw error;
    } finally {
        client.release();
    }
}

export default withTransaction;
