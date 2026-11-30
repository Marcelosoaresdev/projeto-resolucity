import { query } from '../database/conexao.js';

// Tentativas de login: a contagem e o bloqueio sao controlados pelo banco,
// pelas procedures registrar_tentativa_login e conta_bloqueada.
//
// A tabela login_attempts ja existia no banco, mas nenhuma parte do codigo a
// usava: o contador vivia (ou nao vivia) fora do banco.
function createLoginAttemptRepository(dbQuery = query) {
    return {

        // Registra a tentativa. Em caso de sucesso, zera o contador.
        async registrar(email, sucesso) {
            const { rows } = await dbQuery(
                'SELECT * FROM registrar_tentativa_login($1, $2)',
                [email, sucesso]
            );

            return rows[0];
        },

        // Estado do bloqueio de uma conta.
        async bloqueio(email) {
            const { rows } = await dbQuery(
                'SELECT * FROM conta_bloqueada($1)',
                [email]
            );

            return rows[0] || { bloqueado: false, minutos_restantes: 0 };
        }
    };
}

const loginAttemptRepository = createLoginAttemptRepository();

export { createLoginAttemptRepository };
export default loginAttemptRepository;
