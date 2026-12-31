export async function onRequestGet(context){
  const state=crypto.randomUUID()+crypto.randomUUID();
  const url=new URL('https://hevy.com/oauth/authorize');
  url.searchParams.set('client_id',context.env.HEVY_CLIENT_ID);
  url.searchParams.set('redirect_uri','https://make-it-mine.pages.dev/oauth/callback');
  url.searchParams.set('state',state);
  return new Response(null,{status:302,headers:{Location:url.toString(),
    'Set-Cookie':`mim_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600`}});
}
