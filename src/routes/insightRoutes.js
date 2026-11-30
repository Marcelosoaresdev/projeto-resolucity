import { Router } from 'express';
import insightController from '../controllers/insightController.js';

const insightRoutes = Router();

insightRoutes.get('/', insightController.getInsights);
insightRoutes.get('/historico/:id', insightController.getHistorico);

export default insightRoutes;
