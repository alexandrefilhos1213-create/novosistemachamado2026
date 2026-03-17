import { login } from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

export async function loginController(req, res) {
  const { email, senha } = req.body ?? {};
  const session = await login(email, senha);
  return sendSuccess(res, { data: session });
}
