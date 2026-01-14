const API = 'http://localhost:3000';
let TOKEN = null;
let ROLE = null;
let USUARIO_LOGADO = null;


// ================= CARREGAMENTO =================

function mostrarSkeleton() {
    document.getElementById('skeleton').classList.remove('oculto');
    document.getElementById('conteudo-real').innerHTML = '';
}

function esconderSkeleton(conteudoHTML) {
    document.getElementById('skeleton').classList.add('oculto');
    document.getElementById('conteudo-real').innerHTML = conteudoHTML;
}


function mostrarLoader() {
    document.getElementById('loader').classList.remove('oculto');
}

function esconderLoader() {
    document.getElementById('loader').classList.add('oculto');
}


// ================= LOGIN =================
function login() {
    mostrarLoader();

    fetch(API + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            user: usuario.value,
            senha: senha.value
        })
    })
    .then(r => r.json())
    .then(d => {

        esconderLoader();

        if (!d.ok) {
            msg.innerText = 'Usuário ou senha inválidos';
            return;
        }

        TOKEN = d.token;
        ROLE = d.role;

        document.body.className = 'fundo-site';

        document.getElementById('login').classList.add('oculto');
        document.getElementById('site').classList.remove('oculto');

        if (ROLE === 'admin') {
            document.getElementById('menu-admin').style.display = 'inline-block';
        }
        USUARIO_LOGADO = usuario.value.trim();


        abrir('servicos');
    })
    .catch(() => {
        esconderLoader();
        msg.innerText = 'Erro de conexão';
    });
}



// ================= NAVEGAÇÃO =================
function abrir(id, botao = null) {
  // módulos
  document.querySelectorAll('.modulo').forEach(m => m.classList.remove('ativo'));
  const alvo = document.getElementById(id);
  if (alvo) alvo.classList.add('ativo');

  // menu (se existir)
  document.querySelectorAll('header.menu nav button').forEach(b => b.classList.remove('ativo'));
  if (botao) botao.classList.add('ativo');

  // fundo (opcional, se você usa)
  document.body.classList.remove('fundo-site', 'fundo-admin');
  document.body.classList.add(id === 'admin' ? 'fundo-admin' : 'fundo-site');

  // 🔥 atualizações automáticas
  if (id === 'pedidos') carregarMeusPedidos();
  if (id === 'admin') carregarAdmin();
}



// ================= ADMIN =================
function carregarAdmin() {
  if (!TOKEN) return;

  fetch(API + '/admin/pedidos', {
    headers: { Authorization: TOKEN }
  })
    .then(r => r.json())
    .then(lista => {
      // Atualiza cards (se existirem)
      const totalEl = document.getElementById('total-pedidos');
      const pendEl  = document.getElementById('pendentes');
      const concEl  = document.getElementById('concluidos');

      if (totalEl) totalEl.innerText = lista.length;

      // Ajuste de status: se você usa "Aberto" como padrão
      if (pendEl) pendEl.innerText = lista.filter(p => p.status === 'Aberto' || p.status === 'Pendente').length;
      if (concEl) concEl.innerText = lista.filter(p => p.status === 'Concluído').length;

      const alvo = document.getElementById('admin-conteudo');
      if (!alvo) return;

      if (!Array.isArray(lista) || lista.length === 0) {
        alvo.innerHTML = '<p>Nenhum pedido no sistema.</p>';
        return;
      }

      let html = '<h3>Pedidos do Sistema</h3>';

      lista.forEach(p => {
        html += `
          <div class="admin-item">
            <div class="info">
              <p><b>#${p.id}</b> — <span style="color:#00ffff">${p.servico}</span></p>
              <p>Cliente: <b>${p.cliente}</b> • Data: ${p.data}</p>
              <p>${p.descricao || ''}</p>
            </div>

            <div>
              <select id="status-${p.id}">
                <option value="Aberto" ${p.status === 'Aberto' ? 'selected' : ''}>Aberto</option>
                <option value="Em andamento" ${p.status === 'Em andamento' ? 'selected' : ''}>Em andamento</option>
                <option value="Concluído" ${p.status === 'Concluído' ? 'selected' : ''}>Concluído</option>
              </select>

              <div class="acoes" style="margin-top:10px;">
                <button type="button" onclick="atualizarStatus(${p.id})">Salvar</button>
                <button type="button" class="btn-danger" onclick="excluirPedido(${p.id})">Excluir</button>
              </div>
            </div>
          </div>
        `;
      });

      alvo.innerHTML = html;
    })
    .catch(() => {
      const alvo = document.getElementById('admin-conteudo');
      if (alvo) alvo.innerHTML = '<p>Erro ao carregar admin.</p>';
    });
}

function atualizarStatus(id) {
  const select = document.getElementById('status-' + id);
  if (!select) return;

  const status = select.value;

  if (typeof mostrarLoader === 'function') mostrarLoader();

  fetch(API + '/pedido/' + id, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: TOKEN
    },
    body: JSON.stringify({ status })
  })
    .then(r => r.json())
    .then(d => {
      if (typeof esconderLoader === 'function') esconderLoader();

      if (d.erro) {
        alert(d.erro);
        return;
      }

      // atualiza admin e, se estiver no módulo de pedidos, atualiza também
      carregarAdmin();
      carregarMeusPedidos();
    })
    .catch(() => {
      if (typeof esconderLoader === 'function') esconderLoader();
      alert('Erro ao atualizar status');
    });
}

function excluirPedido(id) {
  if (!confirm('Deseja excluir o pedido #' + id + '?')) return;

  if (typeof mostrarLoader === 'function') mostrarLoader();

  fetch(API + '/pedido/' + id, {
    method: 'DELETE',
    headers: { Authorization: TOKEN }
  })
    .then(r => r.json())
    .then(d => {
      if (typeof esconderLoader === 'function') esconderLoader();

      if (!d.ok) {
        alert(d.erro || 'Erro ao excluir');
        return;
      }

      carregarAdmin();
      carregarMeusPedidos();
    })
    .catch(() => {
      if (typeof esconderLoader === 'function') esconderLoader();
      alert('Erro ao excluir pedido');
    });
}



//================Função de Cadastrar====================

function cadastrar() {
    const user = document.getElementById('novoUser').value;
    const senha = document.getElementById('novaSenha').value;

    fetch(API + '/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ user, senha })
    })
    .then(res => res.json())
    .then(data => {
        if (data.ok) {
            document.getElementById('msgCadastro').innerText =
                'Usuário cadastrado com sucesso!';
        } else {
            document.getElementById('msgCadastro').innerText =
                data.erro || 'Erro ao cadastrar';
        }
    })
    .catch(() => {
        document.getElementById('msgCadastro').innerText =
            'Erro de conexão com o servidor';
    });
}


// ---------------- TELAS ----------------
function mostrarCadastro() {
    document.body.classList.add('login-ativo');

    document.getElementById('login').classList.add('oculto');
    document.getElementById('cadastro').classList.remove('oculto');
}

function voltarLogin() {
    document.body.classList.add('login-ativo');

    document.getElementById('cadastro').classList.add('oculto');
    document.getElementById('login').classList.remove('oculto');
}


// GARANTE ESTADO INICIAL CORRETO
function logout() {
    TOKEN = null;
    ROLE = null;

    document.body.className = 'login-ativo fundo-login';

    document.getElementById('menu-admin').style.display = 'none';
    document.getElementById('site').classList.add('oculto');
    document.getElementById('cadastro').classList.add('oculto');
    document.getElementById('login').classList.remove('oculto');
}




window.onload = () => {
    document.body.className = 'login-ativo fundo-login';

    document.getElementById('login').classList.remove('oculto');
    document.getElementById('cadastro').classList.add('oculto');
    document.getElementById('site').classList.add('oculto');
};


function carregarMeusPedidos() {
  const el = document.getElementById('listaPedidos');
  if (!el) return;

  if (!TOKEN) {
    el.innerHTML = '<p>Faça login para ver seus pedidos.</p>';
    return;
  }

  fetch(API + '/meus-pedidos', {
    headers: { Authorization: TOKEN }
  })
    .then(r => r.json())
    .then(lista => {
      if (!Array.isArray(lista) || lista.length === 0) {
        el.innerHTML = '<p>Nenhum pedido encontrado.</p>';
        return;
      }

      let html = '';
      lista.forEach(p => {
        html += `
          <div class="pedido-card">
            <p><b>#${p.id}</b> — ${p.servico}</p>
            <p>Status: <span class="status">${p.status}</span></p>
            <p>${p.descricao || ''}</p>
            <p class="data">${p.data}</p>
          </div>
        `;
      });

      el.innerHTML = html;
    })
    .catch(() => {
      el.innerHTML = '<p>Erro ao carregar pedidos.</p>';
    });
}


function criarPedido() {
  const servico = document.getElementById('servicoSelect').value;
  const descricao = document.getElementById('servicoDescricao').value.trim();

  const msgServico = document.getElementById('msgServico');
  msgServico.innerText = '';

  if (!TOKEN) {
    msgServico.innerText = 'Você precisa estar logado.';
    return;
  }

  // se você tem loader, use
  if (typeof mostrarLoader === 'function') mostrarLoader();

  fetch(API + '/pedido', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: TOKEN
    },
    body: JSON.stringify({ servico, descricao })
  })
    .then(r => r.json())
    .then(d => {
      if (typeof esconderLoader === 'function') esconderLoader();

      if (d.erro) {
        msgServico.innerText = d.erro;
        return;
      }

      msgServico.innerText = `Pedido #${d.id} criado com sucesso!`;
      document.getElementById('servicoDescricao').value = '';

      // Atualiza a lista de pedidos automaticamente
      carregarMeusPedidos();
    })
    .catch(() => {
      if (typeof esconderLoader === 'function') esconderLoader();
      msgServico.innerText = 'Erro ao criar pedido.';
    });
}
