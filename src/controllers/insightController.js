import insightRepository from '../repositories/insightRepository.js';

const insightController = {

    // GET /api/dashboard/insights
    // Roda as consultas complexas e devolve tudo em um payload so.
    async getInsights(req, res) {
        const [
            panorama,
            categoriasSemRelato,
            backlogAntigo,
            rankingCategorias,
            usuariosSemRelato,
            categoriasOrfas
        ] = await Promise.all([
            insightRepository.panorama(),
            insightRepository.categoriasSemRelato(),
            insightRepository.backlogAntigo(15),
            insightRepository.rankingCategorias(),
            insightRepository.usuariosSemRelato(),
            insightRepository.categoriasOrfas()
        ]);

        res.json({
            panorama,
            categoriasSemRelato,
            backlogAntigo,
            rankingCategorias,
            usuariosSemRelato,
            categoriasOrfas
        });
    },

    // GET /api/dashboard/insights/historico/:id
    async getHistorico(req, res) {
        const id = parseInt(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'Id do relato inválido' });
        }

        const eventos = await insightRepository.historico(id);

        res.json(eventos);
    }
};

export default insightController;
