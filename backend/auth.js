// auth.js
const jwt = require('jsonwebtoken');
const SECRET = 'chave_super_secreta';

function autenticar(req, res, next) {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(401).json({ erro: 'Token não fornecido' });
    }

    jwt.verify(token, SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ erro: 'Token inválido' });
        }

        req.user = user;
        next();
    });
}

module.exports = { autenticar, SECRET };
