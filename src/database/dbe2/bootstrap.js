import { pool } from '../conexao.js';
import { schemaSQL, functionsSQL, triggersSQL } from './ddl.js';

// Aplica o DDL do DBE2 uma unica vez por processo.
//
// Os scripts sao idempotentes (IF NOT EXISTS / CREATE OR REPLACE), entao rodar
// de novo apenas sincroniza o banco - e e assim que o schema chega a producao
// sem depender de um passo manual.
let aplicado;

export function aplicarDbe2() {
    if (!aplicado) {
        aplicado = pool.query(schemaSQL)
            .then(() => pool.query(functionsSQL))
            .then(() => pool.query(triggersSQL))
            .then(() => {
                console.log('[dbe2] schema, procedures e triggers aplicados.');
            })
            .catch(error => {
                aplicado = undefined;
                throw error;
            });
    }

    return aplicado;
}

export default aplicarDbe2;
