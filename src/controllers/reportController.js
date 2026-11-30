import reportRepository from '../repositories/reportRepository.js';

const reportController = {
    async createReport(req, res) {
        const { categoria, tipo, endereco, descricao, latitude, longitude } = req.body;
        const userId = req.session.userId;

        try {
            // O controller não sabe como o relatório é construído — responsabilidade da Factory
            const result = await reportRepository.createReport(
                userId, categoria, tipo, endereco, descricao, latitude, longitude
            );

            res.status(201).json(result);
        } catch (error) {
            // A validação de categoria e tipo acontece no banco (DBE2): o
            // SQLSTATE 23503 significa categoria ou tipo invalido.
            if (error.code === '23503') {
                return res.status(400).json({
                    message: error.message?.split('\n')[0] || 'Categoria ou tipo inválido.'
                });
            }

            console.error('Erro ao criar relato:', error);

            res.status(500).json({ message: 'Erro ao registrar o relato.' });
        }
    },

    async listReports(req, res) {
        const { page, limit } = parsePagination(req.query);
        const reports = await reportRepository.listReports(page, limit);
        res.json(reports);
    },

    async listMyReports(req, res) {
        const { page, limit } = parsePagination(req.query);
        const reports = await reportRepository.listByUserId(
            req.session.userId,
            page,
            limit
        );
        res.json(reports);
    },

    async getStats(req, res) {
        const { period, start, end } = req.query;
        const stats = await reportRepository.getStats(period, start, end);
        res.json(stats);
    },

    async updateReport(req, res) {
        const { id } = req.params;
        const userId = req.session.userId;

        const {
            categoria,
            tipo,
            endereco,
            descricao,
            latitude,
            longitude,
            status
        } = req.body;

        const result = await reportRepository.updateReport(
            parseInt(id, 10),
            userId,
            { categoria, tipo, endereco, descricao, latitude, longitude, status }
        );

        if (!result.success) {
            return res.status(403).json({ message: result.message });
        }

        return res.json(result);
    },

    async deleteReport(req, res) {
        const { id } = req.params;
        const userId = req.session.userId;

        const result = await reportRepository.deleteReport(parseInt(id), userId);

        if (!result.success) {
            return res.status(403).json({ message: result.message });
        }

        res.json(result);
    }
};

export default reportController;

function parsePagination(query = {}) {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);

    return { page, limit };
}