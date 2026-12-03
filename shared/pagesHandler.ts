/** Punto de entrada común de las Pages Functions de datos, imágenes y reservas. */
import { createD1Store } from './d1Store';
import { handleInvitaApi } from './invitaApi';
import { parseEnvHostAccounts } from './accounts';
import { type Env, verifyBearerToken } from './pagesAuth';

export async function onInvitaRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  const res = await handleInvitaApi(request, {
    store: createD1Store(env.DB),
    getSession: (req) => verifyBearerToken(req, env),
    envAccounts: parseEnvHostAccounts(env.HOST_ACCOUNTS),
  });
  return res || new Response('Not found', { status: 404 });
}
