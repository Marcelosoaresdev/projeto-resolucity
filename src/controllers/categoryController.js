import categoryRepository from '../repositories/categoryRepository.js';

const categoryController = {

    // GET /api/categorias
    async listCategories(req, res) {
        const categories = await categoryRepository.listCategories();

        res.json(categories);
    },

    // GET /api/categorias/:id
    async getCategory(req, res) {
        const id = parseInt(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'Id da categoria inválido' });
        }

        const category = await categoryRepository.findById(id);

        if (!category) {
            return res.status(404).json({ message: 'Categoria não encontrada' });
        }

        res.json(category);
    }
};

export default categoryController;
