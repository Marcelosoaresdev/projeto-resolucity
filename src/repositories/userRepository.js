import crypto from 'crypto';
import { query } from '../database/conexao.js';

const SALT_LENGTH = 16;

function generateSalt() {
    return crypto.randomBytes(SALT_LENGTH).toString('hex');
}

function hashPassword(password, salt) {
    const hash = crypto.scryptSync(password, salt, 32);
    return `${salt}:${hash.toString('hex')}`;
}

function verifyPassword(password, storedHash) {
    const [salt, hash] = storedHash.split(':');
    const testHash = crypto.scryptSync(password, salt, 32).toString('hex');
    return hash === testHash;
}

function createUserRepository(dbQuery = query) {
    return {
        async createUser(nome, email, senha, confirmationToken, confirmationExpiresAt) {
            const hashedPassword = hashPassword(senha, generateSalt());

            try {
                const { rows } = await dbQuery(`
                    INSERT INTO users (nome, email, senha, status, "confirmationToken", "confirmationExpiresAt")
                    VALUES ($1, $2, $3, 'pendente_confirmacao', $4, $5)
                    RETURNING *
                `, [nome, email, hashedPassword, confirmationToken, confirmationExpiresAt]);

                return {
                    newUser: rows[0],
                    message: 'Cadastro realizado! Verifique seu email.'
                };
            } catch (error) {
                if (error.code === '23505') {
                    return { error: 'Este e-mail já está cadastrado' };
                }

                throw error;
            }
        },

        async findByEmail(email) {
            const { rows } = await dbQuery(
                'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
                [email]
            );

            return rows[0] || null;
        },

        async getLoginLock(email) {
            const { rows } = await dbQuery(
                'SELECT locked_until FROM login_attempts WHERE email = $1 LIMIT 1',
                [email]
            );

            return rows[0]?.locked_until || null;
        },

        async recordFailedLogin(email) {
            const { rows } = await dbQuery(`
                INSERT INTO login_attempts (email, failed_attempts)
                VALUES ($1, 1)
                ON CONFLICT (email) DO UPDATE SET
                    failed_attempts = login_attempts.failed_attempts + 1,
                    locked_until = CASE
                        WHEN (login_attempts.failed_attempts + 1) % 5 = 0 THEN
                            NOW() + CASE
                                WHEN login_attempts.failed_attempts + 1 < 10 THEN INTERVAL '5 minutes'
                                WHEN login_attempts.failed_attempts + 1 < 15 THEN INTERVAL '30 minutes'
                                ELSE INTERVAL '1 hour'
                            END
                        ELSE login_attempts.locked_until
                    END,
                    updated_at = NOW()
                WHERE login_attempts.locked_until IS NULL
                   OR login_attempts.locked_until <= NOW()
                RETURNING failed_attempts, locked_until
            `, [email]);

            if (!rows[0]) {
                return {
                    lockedUntil: await this.getLoginLock(email),
                    newlyLocked: false,
                    durationMinutes: null
                };
            }

            const { failed_attempts: failedAttempts, locked_until: lockedUntil } = rows[0];
            const newlyLocked = failedAttempts % 5 === 0;
            const durationMinutes = newlyLocked
                ? (failedAttempts < 10 ? 5 : failedAttempts < 15 ? 30 : 60)
                : null;

            return { lockedUntil, newlyLocked, durationMinutes };
        },

        async clearFailedLogins(email) {
            await dbQuery('DELETE FROM login_attempts WHERE email = $1', [email]);
        },

        async findById(id) {
            const { rows } = await dbQuery(
                'SELECT * FROM users WHERE id = $1 LIMIT 1',
                [id]
            );

            return rows[0] || null;
        },

        async findByConfirmationToken(token) {
            const { rows } = await dbQuery(
                'SELECT * FROM users WHERE "confirmationToken" = $1 LIMIT 1',
                [token]
            );

            return rows[0] || null;
        },

        async activateUser(token) {
            const { rows } = await dbQuery(
                'SELECT * FROM users WHERE "confirmationToken" = $1 LIMIT 1',
                [token]
            );

            const user = rows[0];

            if (!user) {
                return { error: 'Link inválido.' };
            }

            if (user.status === 'ativo') {
                return { error: 'Link já utilizado. Faça login normalmente.' };
            }

            if (new Date(user.confirmationExpiresAt) < new Date()) {
                return { error: 'Link expirado. Solicite um novo.' };
            }

            const result = await dbQuery(`
                UPDATE users
                SET status = 'ativo', "confirmationToken" = NULL, "confirmationExpiresAt" = NULL
                WHERE id = $1
                RETURNING *
            `, [user.id]);

            return {
                user: result.rows[0],
                message: 'Conta ativada com sucesso!'
            };
        },

        async updateUser(id, data) {
            try {
                const { rows } = await dbQuery(`
                    UPDATE users
                    SET nome = $1, cpf = $2, nascimento = $3, telefone = $4, email = $5
                    WHERE id = $6
                    RETURNING *
                `, [
                    data.nome,
                    data.cpf,
                    data.nascimento,
                    data.telefone,
                    data.email,
                    id
                ]);

                if (!rows[0]) {
                    return { error: 'Usuário não encontrado' };
                }

                return { user: rows[0] };
            } catch (error) {
                if (error.code === '23505') {
                    return { error: 'Este e-mail já está cadastrado' };
                }

                throw error;
            }
        },

        async listUsers(page = 1, limit = 10) {
            const offset = (page - 1) * limit;
            const [{ rows: countRows }, { rows }] = await Promise.all([
                dbQuery('SELECT COUNT(*)::int AS total FROM users'),
                dbQuery(
                    'SELECT * FROM users ORDER BY id LIMIT $1 OFFSET $2',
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
        }
    };
}

const userRepository = createUserRepository();

export { createUserRepository };
export default userRepository;