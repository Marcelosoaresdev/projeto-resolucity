import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import session from 'express-session';
import PgSession from 'connect-pg-simple';
import { pool } from './database/conexao.js';
import authRoutes from './routes/authRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import insightRoutes from './routes/insightRoutes.js';
import { requireAuthPage } from './middlewares/auth.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import './observers/userRegisteredObserver.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Confia no proxy do Vercel para que req.secure e o X-Forwarded-Proto funcionem corretamente.
// Sem isso, express-session não seta cookies Secure mesmo em conexões HTTPS.
app.set('trust proxy', 1);

app.use(express.json());

// Store de sessão persistente no Postgres (Neon).
// Necessário em serverless (Vercel) porque MemoryStore perde a sessão a cada nova instância.
const PgSessionStore = PgSession(session);
const sessionStore = new PgSessionStore({
    pool,
    tableName: 'session',
    createTableIfMissing: true
});

app.use(session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'resolucity-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }
}));
app.use(express.static(path.join(__dirname, '../')));
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/health', healthRoutes);
// Consultas complexas do banco (DBE2): subqueries, window function e
// agregacoes sobre as tabelas relacionadas.
app.use('/api/dashboard/insights', insightRoutes);
// A API responde nos dois prefixos: o CLAUDE.md documenta /api/categories e
// o restante da aplicacao fala em portugues (/categorias).
app.use('/api/categorias', categoryRoutes);
app.use('/api/categories', categoryRoutes);

// Rota de API inexistente devolve JSON, nao o HTML padrao do Express.
// Precisa vir depois das rotas de API acima.
app.use('/api', notFound);

app.get('/', (req, res) => {
    if (req.session.userId) return res.redirect('/meus-relatos');
    res.sendFile(path.join(__dirname, '../index.html'));
});
app.get('/login',        (req, res) => res.sendFile(path.join(__dirname, '../public/views/login.html')));
app.get('/categorias',  (req, res) => res.sendFile(path.join(__dirname, '../public/views/categorias.html')));
app.get('/estatisticas',(req, res) => res.sendFile(path.join(__dirname, '../public/views/estatisticas.html')));
app.get('/contato',     (req, res) => res.sendFile(path.join(__dirname, '../public/views/contato.html')));
app.get('/sobre',       (req, res) => res.sendFile(path.join(__dirname, '../public/views/sobre.html')));
app.get('/relatar',      requireAuthPage, (req, res) => res.sendFile(path.join(__dirname, '../public/views/relatar.html')));
app.get('/meus-relatos', requireAuthPage, (req, res) => res.sendFile(path.join(__dirname, '../public/views/meus-relatos.html')));
app.get('/perfil',        requireAuthPage, (req, res) => res.sendFile(path.join(__dirname, '../public/perfil/index.html')));
app.get('/mapa',        (req, res) => res.sendFile(path.join(__dirname, '../public/views/mapa.html')));

// Tratamento global de erro: tem de ser o ultimo middleware registrado.
// O Express 5 encaminha automaticamente rejeicoes de handlers async para ca.
app.use(errorHandler);

export default app;
