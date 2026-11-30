import { describe, assert } from 'poku';
import categoryController from '../controllers/categoryController.js';
import categoryRepository from '../repositories/categoryRepository.js';

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(data) {
        this.body = data;
    }
});

await describe('Category Controller - listCategories', async () => {
    const fakeCategories = [
        { id: 1, nome: 'Acessibilidade', descricao: null, tipos: ['Rampa bloqueada'] }
    ];

    categoryRepository.listCategories = async () => fakeCategories;

    const res = createResponse();

    await categoryController.listCategories({}, res);

    assert.strictEqual(res.statusCode, null);
    assert.deepStrictEqual(res.body, fakeCategories);
});

await describe('Category Controller - getCategory', async () => {
    categoryRepository.findById = async () => ({
        id: 1,
        nome: 'Acessibilidade',
        descricao: null,
        tipos: []
    });

    const res = createResponse();

    await categoryController.getCategory({ params: { id: '1' } }, res);

    assert.strictEqual(res.statusCode, null);
    assert.strictEqual(res.body.nome, 'Acessibilidade');
});

await describe('Category Controller - getCategory não encontrada', async () => {
    categoryRepository.findById = async () => null;

    const res = createResponse();

    await categoryController.getCategory({ params: { id: '99' } }, res);

    assert.strictEqual(res.statusCode, 404);
    assert.deepStrictEqual(res.body, { message: 'Categoria não encontrada' });
});

await describe('Category Controller - getCategory com id inválido', async () => {
    const res = createResponse();

    await categoryController.getCategory({ params: { id: 'abc' } }, res);

    assert.strictEqual(res.statusCode, 400);
    assert.deepStrictEqual(res.body, { message: 'Id da categoria inválido' });
});
