import { verifyToken } from "../services/auth.services.js";

function checkAuthentication(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    next();
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    next();
    return;
  }
  req.user = payload;
  next();

}

export { checkAuthentication };
