const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

console.log('### SERVER CORRETO CARREGADO ###');

const usuariosFile = path.join(__dirname, 'usuarios.json');

function carregarUsuarios() {
  if (!fs.existsSync(usuariosFile)) {
    // cria com admin padrão
    const initial = [{ user: 'admin', senha: 'admin', role: 'admin' }];
    fs.writeFileSync(usuariosFile, JSON.stringify(initial, null, 2));
  }
  return JSON.parse(fs.readFileSync(usuariosFile, 'utf-8'));
}

function salvarUsuarios(lista) {
  fs.writeFileSync(usuariosFile, JSON.stringify(lista, null, 2));
}

// ✅ agora usuarios vem do arquivo (persistente)
let usuarios = carregarUsuarios();

const pedidos = [];
let pedidoId = 1;

// TESTE
app.get('/', (req, res) => {
  res.send('Servidor ONLINE');
});

// LOGIN
app.post('/login', (req, res) => {
  const { user, senha } = req.body;

  const encontrado = usuarios.find(
    u => u.user === user && u.senha === senha
  );

  if (!encontrado) return res.json({ ok: false });

  res.json({
    ok: true,
    token: user,          // simples por enquanto
    role: encontrado.role
  });
});

// CADASTRO (salva em arquivo)
app.post('/register', (req, res) => {
  const { user, senha } = req.body;

  if (!user || !senha) {
    return res.status(400).json({ erro: 'Dados inválidos' });
  }

  if (usuarios.find(u => u.user === user)) {
    return res.status(400).json({ erro: 'Usuário já existe' });
  }

  usuarios.push({ user, senha, role: 'cliente' });
  salvarUsuarios(usuarios);

  res.json({ ok: true });
});

// CRIAR PEDIDO
app.post('/pedido', (req, res) => {
  // cliente vem do "token" simples (por enquanto)
  const cliente = req.headers.authorization;

  if (!cliente) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }

  const { servico, descricao } = req.body;

  if (!servico) {
    return res.status(400).json({ erro: 'Informe o serviço' });
  }

  const novoPedido = {
    id: pedidoId++,
    cliente,
    servico,
    descricao: descricao || '',
    status: 'Aberto',
    data: new Date().toLocaleDateString()
  };

  pedidos.push(novoPedido);
  res.json(novoPedido);
});


// PEDIDOS DO CLIENTE
app.get('/meus-pedidos/:cliente', (req, res) => {
  const { cliente } = req.params;
  res.json(pedidos.filter(p => p.cliente === cliente));
});

app.get('/meus-pedidos', (req, res) => {
  const cliente = req.headers.authorization;

  if (!cliente) {
    return res.status(401).json({ erro: 'Não autenticado' });
  }

  const lista = pedidos.filter(p => p.cliente === cliente);
  res.json(lista);
});


// ADMIN - TODOS
app.get('/admin/pedidos', (req, res) => {
  res.json(pedidos);
});

// ATUALIZAR STATUS
app.put('/pedido/:id', (req, res) => {
  const pedido = pedidos.find(p => p.id == req.params.id);
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado' });

  const { status } = req.body;
  if (!status) return res.status(400).json({ erro: 'Status inválido' });

  pedido.status = status;
  res.json(pedido);
});

// DELETAR
app.delete('/pedido/:id', (req, res) => {
  const index = pedidos.findIndex(p => p.id == req.params.id);
  if (index === -1) return res.status(404).json({ erro: 'Pedido não encontrado' });

  pedidos.splice(index, 1);
  res.json({ ok: true });
});

// ✅ manter no FINAL
app.listen(3000, () => {
  console.log('Servidor rodando na porta 3000');
});

