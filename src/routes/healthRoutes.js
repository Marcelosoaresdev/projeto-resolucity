import { Router } from 'express';
import { query } from '../database/conexao.js';

const router = Router();

// Health check: usado pelo orquestrador (Azure App Service, Vercel) para
// saber se a aplicacao esta viva e se ela alcanca o banco.
router.get('/', async (req, res) => {
    try {
        await query('SELECT 1');
        res.json({ status: 'ok', database: 'ok' });
    } catch (error) {
        console.error('[health] falha ao consultar o banco:', error);
        res.status(503).json({ status: 'degraded', database: 'erro' });
    }
});

export default router;
