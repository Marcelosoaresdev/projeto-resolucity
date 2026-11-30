import { describe, assert } from 'poku';
import { createCategoryRepository } from '../repositories/categoryRepository.js';

await describe('Category Repository - listCategories', async () => {
    const fakeRows = [
        {
            id: 1,
            nome: 'Acessibilidade',
            descricao: 'Problemas de mobilidade',
            tipos: ['Rampa bloqueada', 'Piso irregular']
        },
        {
            id: 2,
            nome: 'Outros',
            descricao: null,
            tipos: []
        }
    ];

    const fakeQuery = async () => ({ rows: fakeRows });
    const repository = createCategoryRepository(fakeQuery);

    const categories = await repository.listCategories();

    assert.strictEqual(categories.length, 2);
    assert.strictEqual(categories[0].nome, 'Acessibilidade');
    assert.deepStrictEqual(categories[0].tipos, ['Rampa bloqueada', 'Piso irregular']);
    assert.deepStrictEqual(categories[1].tipos, []);
});

await describe('Category Repository - tipos em texto JSON', async () => {
    const fakeQuery = async () => ({
        rows: [{
            id: 3,
            nome: 'Ciclismo',
            descricao: null,
            tipos: '["Ciclofaixa danificada"]'
        }]
    });

    const repository = createCategoryRepository(fakeQuery);
    const categories = await repository.listCategories();

    assert.deepStrictEqual(categories[0].tipos, ['Ciclofaixa danificada']);
});

await describe('Category Repository - findById', async () => {
    const fakeQuery = async () => ({
        rows: [{ id: 4, nome: 'Educação', descricao: 'Escolas', tipos: ['Escola sem manutenção'] }]
    });

    const repository = createCategoryRepository(fakeQuery);
    const categoria = await repository.findById(4);

    assert.strictEqual(categoria.nome, 'Educação');
});

await describe('Category Repository - findById não encontrado', async () => {
    const fakeQuery = async () => ({ rows: [] });

    const repository = createCategoryRepository(fakeQuery);

    assert.strictEqual(await repository.findById(99), null);
});
