// Middlewares de tratamento de erro da API.
// Precisam ser registrados no fim da cadeia do Express: o de erro recebe
// 4 argumentos (erro, req, res, next) e o Express so o reconhece com essa aridade.

/**
 * Rota de API inexistente.
 * Sem isso o Express devolve o HTML padrao de 404, o que quebra o contrato
 * JSON que o front-end consome via Axios.
 */
export function notFound(req, res, next) {
    res.status(404).json({
        message: `Rota nao encontrada: ${req.method} ${req.originalUrl}`
    });
}

/**
 * Tratamento global de erro.
 * No log do servidor fica o detalhe; na resposta vai apenas a mensagem,
 * sem stack trace - em serverless o stack trace vaza a implementacao.
 */
export function errorHandler(err, req, res, next) {
    console.error(`[erro] ${req.method} ${req.originalUrl} -`, err);

    // Se a resposta ja comecou, nao da para trocar o status: delega ao Express.
    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || err.statusCode || 500;

    res.status(status).json({
        message: status >= 500 ? 'Erro interno do servidor' : err.message
    });
}
