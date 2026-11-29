import { Router } from 'express';
import categoryController from '../controllers/categoryController.js';

const categoryRoutes = Router();

categoryRoutes.get('/', categoryController.listCategories);
categoryRoutes.get('/:id', categoryController.getCategory);

export default categoryRoutes;
