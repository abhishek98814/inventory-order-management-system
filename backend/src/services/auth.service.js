
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const pool = require('../config/db')
const env = require('../config/env')
const { AppError } = require('../utils/AppError')


const SALT_ROUNDS = 12;


const signToken = (user) => {
    return jwt.sign({id:user.id, role:user.role}, env.jwtSecret, {expiresIn: env.jwtExpiresIn})
}


const registerUser = async({name, email, password}) =>{
const hashedPass = await bcrypt.hash(password, SALT_ROUNDS);

const {rows} = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'customer')
     RETURNING id, name, email, role, created_at`,
    [name, email, hashedPass])

    const user = rows[0]
    return {user, token:signToken(user)}
}


const loginUser = async({email, password}) =>{
    const {rows} = await pool.query(
        `SELECT id, name, email, role, password_hash
     FROM users WHERE email = $1`,
    [email]
    )
    const user = rows[0]
    const passwordMatches = user && (await bcrypt.compare(password, user.password_hash))

    if (!passwordMatches) {
        throw new AppError('Invalid email or password', 401)
    }

   delete user.password_hash
    return {user, token:signToken(user)}
}


const getProfile = async(userId)=>{
    const {rows} = await pool.query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [userId]
    )
    if (rows.length === 0) throw new AppError('User not found', 404);
    return rows[0]
}

module.exports = {registerUser, loginUser, getProfile}






