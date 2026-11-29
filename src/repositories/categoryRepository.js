import { query } from '../database/conexao.js';

// Normaliza a linha do banco: o campo tipos e JSONB e o node-postgres pode
// devolver tanto o objeto ja parseado quanto o texto, dependendo do driver.
function normalize(row) {
    if (!row) return null;

    let tipos = row.tipos;

    if (typeof tipos === 'string') {
        try {
            tipos = JSON.parse(tipos);
        } catch {
            tipos = [];
        }
    }

    return {
        id: row.id,
        nome: row.nome,
        descricao: row.descricao,
        tipos: Array.isArray(tipos) ? tipos : []
    };
}

function createCategoryRepository(dbQuery = query) {
    return {

        async listCategories() {
            const { rows } = await dbQuery(
                'SELECT id, nome, descricao, tipos FROM categories ORDER BY nome'
            );

            return rows.map(normalize);
        },

        async findById(id) {
            const { rows } = await dbQuery(
                'SELECT id, nome, descricao, tipos FROM categories WHERE id = $1',
                [id]
            );

            return normalize(rows[0]);
        },

        async findByName(nome) {
            const { rows } = await dbQuery(
                'SELECT id, nome, descricao, tipos FROM categories WHERE nome = $1',
                [nome]
            );

            return normalize(rows[0]);
        }
    };
}

const categoryRepository = createCategoryRepository();

export { createCategoryRepository, normalize };
export default categoryRepository;
