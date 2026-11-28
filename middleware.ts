// Middleware Vercel (Routing Middleware, exécuté avant les fichiers statiques).
// Protège tout le site par mot de passe ; voir deploy/access-gate.ts et docs/deploiement.md.
import { handleAccess } from './deploy/access-gate.js';

export const config = {
  // Icônes laissées publiques : iOS les télécharge sans cookie lors de l'ajout à l'écran d'accueil.
  matcher: ['/((?!icons/|favicon\\.svg).*)'],
};

export default function middleware(request: Request): Promise<Response | undefined> {
  // Ne rien renvoyer laisse Vercel servir l'application normalement.
  return handleAccess(request, { password: process.env.ACCESS_PASSWORD });
}
