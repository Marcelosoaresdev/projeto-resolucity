import { describe, assert } from 'poku';
import { notFound, errorHandler } from '../middlewares/errorHandler.js';

const createResponse = () => ({
    statusCode: null,
    body: null,
    headersSent: false,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(data) {
        this.body = data;
    }
});

await describe('Error Handler - notFound devolve JSON 404', () => {
    const req = { method: 'GET', originalUrl: '/api/nao-existe' };
    const res = createResponse();

    notFound(req, res, () => {});

    assert.strictEqual(res.statusCode, 404);
    assert.ok(res.body.message.includes('/api/nao-existe'));
});

await describe('Error Handler - erro 500 nao vaza a mensagem interna', () => {
    const req = { method: 'GET', originalUrl: '/api/reports' };
    const res = createResponse();

    errorHandler(new Error('detalhe interno do banco'), req, res, () => {});

    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.message, 'Erro interno do servidor');
});

await describe('Error Handler - erro 4xx preserva a mensagem', () => {
    const req = { method: 'GET', originalUrl: '/api/reports/999' };
    const res = createResponse();

    const error = new Error('Relato nao encontrado');
    error.status = 404;

    errorHandler(error, req, res, () => {});

    assert.strictEqual(res.statusCode, 404);
    assert.strictEqual(res.body.message, 'Relato nao encontrado');
});

await describe('Error Handler - resposta ja iniciada delega ao Express', () => {
    const req = { method: 'GET', originalUrl: '/api/reports' };
    const res = createResponse();
    res.headersSent = true;

    let delegated = false;
    errorHandler(new Error('boom'), req, res, () => { delegated = true; });

    assert.strictEqual(delegated, true);
    assert.strictEqual(res.statusCode, null);
});
