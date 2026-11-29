// Lista canonica de categorias da plataforma.
//
// Antes esta lista vivia em tres lugares diferentes - hardcoded no HTML do
// formulario, hardcoded no HTML do filtro do mapa e hardcoded no JS do
// formulario - e as tres divergiam. O nome da categoria e o que identifica o
// relato, entao precisa ter uma unica fonte de verdade: o servidor.
//
// `nome` e o valor gravado em reports.categoria e o que o filtro por
// categoria compara. `tipos` sao os sub-tipos exibidos no campo "Tipo do
// Problema" do formulario.

export const CATEGORIAS = [
    {
        nome: 'Acessibilidade',
        descricao: 'Problemas que afetam a mobilidade e a acessibilidade de pedestres.',
        tipos: ['Rampa bloqueada', 'Piso irregular', 'Sem elevador']
    },
    {
        nome: 'Ciclismo',
        descricao: 'Ciclofaixas, bicicletarios e rotas de bicicleta em mau estado.',
        tipos: ['Ciclofaixa danificada', 'Ausência de ciclofaixa']
    },
    {
        nome: 'Comércio e Fiscalização',
        descricao: 'Ocupação irregular de calçadas e propaganda irregular.',
        tipos: ['Calçada irregular', 'Propaganda irregular']
    },
    {
        nome: 'Corrupção e Má Gestão',
        descricao: 'Denúncias sobre má gestão de recursos públicos.',
        tipos: ['Denúncia anônima']
    },
    {
        nome: 'Drenagem',
        descricao: 'Bocas de lobo entupidas, alagamentos e drenagem insuficiente.',
        tipos: ['Boca de lobo entupida', 'Alagamento']
    },
    {
        nome: 'Educação',
        descricao: 'Escolas e equipamentos públicos de educação sem manutenção.',
        tipos: ['Escola sem manutenção']
    },
    {
        nome: 'Habitação',
        descricao: 'Áreas de risco, construções irregulares e moradia inadequada.',
        tipos: ['Área de risco', 'Construção irregular']
    },
    {
        nome: 'Infraestrutura',
        descricao: 'Buracos, iluminação, calçadas, lombadas e placas.',
        tipos: ['Buraco', 'Iluminação queimada', 'Calçada quebrada', 'Lombada', 'Placa indisível']
    },
    {
        nome: 'Limpeza Urbana e Lixo',
        descricao: 'Lixo acumulado, entulho e áreas contaminadas.',
        tipos: ['Lixo acumulado', 'Área contaminada']
    },
    {
        nome: 'Meio Ambiente',
        descricao: 'Desmatamento, poluição e maus-tratos com a natureza.',
        tipos: ['Desmatamento', 'Poluição', 'Maus-tratos']
    },
    {
        nome: 'Obras',
        descricao: 'Obras abandonadas, sinalização ausente e entulho de obra.',
        tipos: ['Obra abandonada', 'Maus sinalização']
    },
    {
        nome: 'Redes Elétricas/Luz',
        descricao: 'Fiação exposta, postes danificados e falta de iluminação.',
        tipos: ['Fiação exposta', 'Postes danificados']
    },
    {
        nome: 'Saúde Pública',
        descricao: 'Esgoto a céu aberto, insetos e saneamento precário.',
        tipos: ['Acúmulo de insetos', 'Esgoto a céu aberto']
    },
    {
        nome: 'Segurança',
        descricao: 'Furtos, vandalismo e situações de risco à segurança pública.',
        tipos: ['Furto', 'Vandalismo', 'Drogas']
    },
    {
        nome: 'Transporte',
        descricao: 'Pontos de ônibus, placas de rua e transporte público.',
        tipos: ['Ponto de ônibus danificado', 'Placa de rua ausente']
    },
    {
        nome: 'Outros',
        descricao: 'Problemas que não se encaixam nas demais categorias.',
        tipos: ['Outro problema']
    }
];

export default CATEGORIAS;
