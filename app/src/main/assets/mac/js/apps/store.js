/* ==========================================================================
   Mamute OS — apps/store.js
   Loja Mamute: catálogo de apps de terceiros com ícones próprios. Instalar
   cria de verdade a pasta /Aplicativos/<id>.app (manifesto + dados) dentro
   da pasta Mamute OS e registra o app no Launchpad/Dock. Desinstalar apaga
   a pasta do app e os dados dele do armazenamento.
   ========================================================================== */
const StoreApps = (() => {
  const DIR = '/Aplicativos';
  const CATALOG = [
    { id: 'chrome', name: 'Chrome', brand: 'chrome', category: 'Navegadores', url: 'https://www.google.com/chrome/', search: 'https://www.google.com/search?q=', pkg: 'com.android.chrome', desc: 'Navegador do Google. O Mamute OS abre links e pesquisas no Chrome instalado no aparelho.', featured: true },
    { id: 'firefox', name: 'Firefox', brand: 'firefox', category: 'Navegadores', url: 'https://www.mozilla.org/firefox/', search: 'https://www.google.com/search?q=', pkg: 'org.mozilla.firefox', desc: 'Navegador livre da Mozilla. Alternativa ao Chrome para abrir links e pesquisas.' },
    { id: 'discord', name: 'Discord', brand: 'discord', category: 'Comunicação', url: 'https://discord.com/app', search: 'https://www.google.com/search?q=site%3Adiscord.com+', pkg: 'com.discord', desc: 'Conversas por voz, texto e comunidades. Atalho para o Discord no navegador.', featured: true },
    { id: 'spotify', name: 'Spotify', brand: 'spotify', category: 'Música', url: 'https://open.spotify.com/', search: 'https://open.spotify.com/search/', pkg: 'com.spotify.music', desc: 'Música e podcasts. Pesquisa e abre o player web no navegador padrão.', featured: true },
    { id: 'whatsapp', name: 'WhatsApp', brand: 'whatsapp', category: 'Comunicação', url: 'https://web.whatsapp.com/', search: 'https://www.google.com/search?q=site%3Aweb.whatsapp.com+', pkg: 'com.whatsapp', desc: 'Mensagens. Atalho para o WhatsApp Web; para o app completo use a Play Store.', featured: true },
    { id: 'telegram', name: 'Telegram', brand: 'telegram', category: 'Comunicação', url: 'https://web.telegram.org/', search: 'https://www.google.com/search?q=site%3Atelegram.org+', pkg: 'org.telegram.messenger', desc: 'Mensagens e canais. Abre o Telegram Web no navegador.' },
    { id: 'instagram', name: 'Instagram', brand: 'instagram', category: 'Comunicação', url: 'https://www.instagram.com/', search: 'https://www.google.com/search?q=site%3Ainstagram.com+', pkg: 'com.instagram.android', desc: 'Fotos e vídeos. Atalho para o Instagram no navegador.', featured: true },
    { id: 'youtube', name: 'YouTube', brand: 'youtube', category: 'Vídeo', url: 'https://www.youtube.com/', search: 'https://www.youtube.com/results?search_query=', pkg: 'com.google.android.youtube', desc: 'Vídeos. Pesquisa e abre o YouTube no navegador padrão.', featured: true },
    { id: 'netflix', name: 'Netflix', brand: 'netflix', category: 'Vídeo', url: 'https://www.netflix.com/', search: 'https://www.netflix.com/search?q=', pkg: 'com.netflix.mediaclient', desc: 'Filmes e séries. Atalho para a Netflix no navegador.', featured: true },
    { id: 'twitch', name: 'Twitch', brand: 'twitch', category: 'Vídeo', url: 'https://www.twitch.tv/', search: 'https://www.twitch.tv/search?term=', pkg: 'tv.twitch.android.app', desc: 'Transmissões ao vivo. Pesquisa e abre a Twitch no navegador.' },
    { id: 'gmail', name: 'Gmail', brand: 'gmail', category: 'Produtividade', url: 'https://mail.google.com/', search: 'https://www.google.com/search?q=site%3Amail.google.com+', pkg: 'com.google.android.gm', desc: 'E-mail do Google. Atalho para o Gmail no navegador.' },
    /* ---- v2.0.0: Loja Mamute 2.0 com mais apps e destaques ---- */
    { id: 'x', name: 'X (Twitter)', brand: 'x', category: 'Comunicação', url: 'https://x.com/', search: 'https://x.com/search?q=', pkg: 'com.twitter.android', desc: 'Posts e notícias em tempo real. Atalho para o X no navegador.', featured: true },
    { id: 'reddit', name: 'Reddit', brand: 'reddit', category: 'Comunidade', url: 'https://www.reddit.com/', search: 'https://www.reddit.com/search/?q=', pkg: 'com.reddit.frontpage', desc: 'Comunidades e discussões por assunto. Pesquisa e abre o Reddit no navegador.', featured: true },
    { id: 'github', name: 'GitHub', brand: 'github', category: 'Desenvolvimento', url: 'https://github.com/', search: 'https://github.com/search?q=', pkg: 'com.github.android', desc: 'Código aberto e projetos. Atalho para o GitHub no navegador.' },
    { id: 'wikipedia', name: 'Wikipédia', brand: 'wikipedia', category: 'Educação', url: 'https://pt.wikipedia.org/', search: 'https://pt.wikipedia.org/w/index.php?search=', pkg: 'org.wikipedia', desc: 'A enciclopédia livre em português. Pesquisa e abre no navegador.', featured: true },
    { id: 'tiktok', name: 'TikTok', brand: 'tiktok', category: 'Vídeo', url: 'https://www.tiktok.com/', search: 'https://www.tiktok.com/search?q=', pkg: 'com.zhiliaoapp.musically', desc: 'Vídeos curtos. Atalho para o TikTok no navegador.', featured: true },
    { id: 'maps', name: 'Google Maps', brand: 'maps', category: 'Utilidades', url: 'https://www.google.com/maps', search: 'https://www.google.com/maps/search/', pkg: 'com.google.android.apps.maps', desc: 'Mapas, rotas e lugares. Pesquisa e abre o Maps no navegador.' },
    { id: 'linkedin', name: 'LinkedIn', brand: 'linkedin', category: 'Trabalho', url: 'https://www.linkedin.com/', search: 'https://www.linkedin.com/search/results/all/?keywords=', pkg: 'com.linkedin.android', desc: 'Rede profissional, vagas e contatos. Atalho no navegador.' },
    { id: 'amazon', name: 'Amazon', brand: 'amazon', category: 'Compras', url: 'https://www.amazon.com.br/', search: 'https://www.amazon.com.br/s?k=', pkg: 'com.amazon.mShop.android.shopping', desc: 'Loja online. Pesquisa e abre a Amazon no navegador.' },
    { id: 'mercadolivre', name: 'Mercado Livre', brand: 'mercadolivre', category: 'Compras', url: 'https://www.mercadolivre.com.br/', search: 'https://lista.mercadolivre.com.br/', pkg: 'com.mercadolibre', desc: 'Compras e vendas no Brasil. Pesquisa e abre o Mercado Livre no navegador.', featured: true },
    { id: 'drive', name: 'Google Drive', brand: 'drive', category: 'Produtividade', url: 'https://drive.google.com/', search: 'https://drive.google.com/drive/search?q=', pkg: 'com.google.android.apps.docs', desc: 'Arquivos na nuvem do Google. Atalho para o Drive no navegador.' },
    { id: 'duolingo', name: 'Duolingo', brand: 'duolingo', category: 'Educação', url: 'https://www.duolingo.com/', search: 'https://www.google.com/search?q=site%3Aduolingo.com+', pkg: 'com.duolingo', desc: 'Aprender idiomas jogando. Atalho para o Duolingo no navegador.' },
    { id: 'pinterest', name: 'Pinterest', brand: 'pinterest', category: 'Fotos', url: 'https://www.pinterest.com/', search: 'https://www.pinterest.com/search/pins/?q=', pkg: 'com.pinterest', desc: 'Ideias e imagens para inspirar. Pesquisa e abre o Pinterest no navegador.' },
    /* ---- v2.1.0: Loja Mamute com IA, design e apps do dia a dia ---- */
    { id: 'chatgpt', name: 'ChatGPT', brand: 'chatgpt', category: 'Inteligência Artificial', url: 'https://chatgpt.com/', search: 'https://chatgpt.com/?q=', pkg: 'com.openai.chatgpt', desc: 'Assistente de IA da OpenAI. Abre o ChatGPT no Navegador Mamute (ou no externo) e na Play Store.', featured: true },
    { id: 'gemini', name: 'Gemini', brand: 'gemini', category: 'Inteligência Artificial', url: 'https://gemini.google.com/app', search: 'https://www.google.com/search?q=', pkg: 'com.google.android.apps.bard', desc: 'IA do Google. Atalho para o Gemini no Navegador Mamute e na Play Store.', featured: true },
    { id: 'claude', name: 'Claude', brand: 'claude', category: 'Inteligência Artificial', url: 'https://claude.ai/new', search: 'https://www.google.com/search?q=site%3Aclaude.ai+', pkg: 'com.anthropic.claude', desc: 'Assistente de IA da Anthropic. Atalho para o Claude no Navegador Mamute.', featured: true },
    { id: 'copilot', name: 'Microsoft Copilot', brand: 'copilot', category: 'Inteligência Artificial', url: 'https://copilot.microsoft.com/', search: 'https://www.bing.com/search?q=', pkg: 'com.microsoft.copilot', desc: 'IA da Microsoft com busca na web. Atalho no Navegador Mamute.', featured: true },
    { id: 'perplexity', name: 'Perplexity', brand: 'perplexity', category: 'Inteligência Artificial', url: 'https://www.perplexity.ai/', search: 'https://www.perplexity.ai/search?q=', pkg: 'ai.perplexity.app.android', desc: 'Busca com IA e fontes citadas. Pesquisa e abre no Navegador Mamute.' },
    { id: 'deepseek', name: 'DeepSeek', brand: 'deepseek', category: 'Inteligência Artificial', url: 'https://chat.deepseek.com/', search: 'https://www.google.com/search?q=site%3Adeepseek.com+', pkg: 'com.deepseek.chat', desc: 'Assistente de IA gratuito. Atalho no Navegador Mamute.' },
    { id: 'grok', name: 'Grok', brand: 'grok', category: 'Inteligência Artificial', url: 'https://grok.com/', search: 'https://www.google.com/search?q=site%3Agrok.com+', pkg: 'ai.x.grok', desc: 'IA da xAI. Atalho no Navegador Mamute.' },
    { id: 'canva', name: 'Canva', brand: 'canva', category: 'Design', url: 'https://www.canva.com/', search: 'https://www.canva.com/search?q=', pkg: 'com.canva.editor', desc: 'Design de posts, cartões e apresentações. Pesquisa e abre no Navegador Mamute.', featured: true },
    { id: 'figma', name: 'Figma', brand: 'figma', category: 'Design', url: 'https://www.figma.com/files/', search: 'https://www.figma.com/community/search?q=', pkg: 'com.figma.mirror', desc: 'Design de interfaces e protótipos. Atalho no Navegador Mamute.' },
    { id: 'capcut', name: 'CapCut', brand: 'capcut', category: 'Vídeo', url: 'https://www.capcut.com/', search: 'https://www.google.com/search?q=site%3Acapcut.com+', pkg: 'com.lemon.lvoverseas', desc: 'Editor de vídeo. Atalho para o CapCut no Navegador Mamute e na Play Store.' },
    { id: 'threads', name: 'Threads', brand: 'threads', category: 'Comunicação', url: 'https://www.threads.net/', search: 'https://www.threads.net/search?q=', pkg: 'com.instagram.barcelona', desc: 'Conversas da Meta. Pesquisa e abre no Navegador Mamute.' },
    { id: 'snapchat', name: 'Snapchat', brand: 'snapchat', category: 'Comunicação', url: 'https://web.snapchat.com/', search: 'https://www.google.com/search?q=site%3Asnapchat.com+', pkg: 'com.snapchat.android', desc: 'Mensagens e fotos que somem. Atalho para o Snapchat na web.' },
    { id: 'kwai', name: 'Kwai', brand: 'kwai', category: 'Vídeo', url: 'https://www.kwai.com/', search: 'https://www.google.com/search?q=site%3Akwai.com+', pkg: 'com.kwai.video', desc: 'Vídeos curtos. Atalho no Navegador Mamute.' },
    { id: 'ifood', name: 'iFood', brand: 'ifood', category: 'Compras', url: 'https://www.ifood.com.br/', search: 'https://www.ifood.com.br/busca?q=', pkg: 'br.com.brainweb.ifood', desc: 'Comida e mercado por delivery. Pesquisa e abre no Navegador Mamute.' },
    { id: 'uber', name: 'Uber', brand: 'uber', category: 'Utilidades', url: 'https://m.uber.com/', search: 'https://www.google.com/search?q=site%3Auber.com+', pkg: 'com.ubercab', desc: 'Viagens e entregas. Atalho para o site da Uber e a Play Store.' },
    { id: 'shopee', name: 'Shopee', brand: 'shopee', category: 'Compras', url: 'https://shopee.com.br/', search: 'https://shopee.com.br/search?keyword=', pkg: 'com.shopee.br', desc: 'Compras online. Pesquisa e abre no Navegador Mamute.' },
    { id: 'booking', name: 'Booking.com', brand: 'booking', category: 'Viagens', url: 'https://www.booking.com/', search: 'https://www.booking.com/searchresults.pt-br.html?ss=', pkg: 'com.booking', desc: 'Hotéis e hospedagens. Pesquisa e abre no Navegador Mamute.' },
    { id: 'notion', name: 'Notion', brand: 'notion', category: 'Produtividade', url: 'https://www.notion.so/', search: 'https://www.google.com/search?q=site%3Anotion.so+', pkg: 'notion.id', desc: 'Notas, wikis e projetos. Atalho no Navegador Mamute.' },
    { id: 'globoplay', name: 'Globoplay', brand: 'globoplay', category: 'Vídeo', url: 'https://globoplay.globo.com/', search: 'https://globoplay.globo.com/busca/?q=', pkg: 'com.globo.globoplay', desc: 'Filmes, séries e TV ao vivo. Atalho no Navegador Mamute.' },
    /* ---- v2.2.0: Loja Mamute com música, educação, trabalho, leitura, saúde e finanças ---- */
    { id: 'deezer', name: 'Deezer', brand: 'deezer', category: 'Música', url: 'https://www.deezer.com/', search: 'https://www.deezer.com/search/', pkg: 'com.deezer.android.app', desc: 'Música e podcasts. Atalho para o Deezer no Navegador Mamute e na Play Store.' },
    { id: 'soundcloud', name: 'SoundCloud', brand: 'soundcloud', category: 'Música', url: 'https://soundcloud.com/', search: 'https://soundcloud.com/search?q=', pkg: 'com.soundcloud.android', desc: 'Música independente e mixes enviados pela comunidade. Atalho no Navegador Mamute.' },
    { id: 'ytmusic', name: 'YouTube Music', brand: 'ytmusic', category: 'Música', url: 'https://music.youtube.com/', search: 'https://music.youtube.com/search?q=', pkg: 'com.google.android.apps.youtube.music', desc: 'Músicas, clipes e rádios do YouTube. Atalho no Navegador Mamute.', featured: true },
    { id: 'khan', name: 'Khan Academy', brand: 'khan', category: 'Educação', url: 'https://pt.khanacademy.org/', search: 'https://pt.khanacademy.org/search?page_search_query=', pkg: 'org.khanacademy.android', desc: 'Aulas gratuitas de matemática, ciências e mais. Atalho no Navegador Mamute.', featured: true },
    { id: 'coursera', name: 'Coursera', brand: 'coursera', category: 'Educação', url: 'https://www.coursera.org/', search: 'https://www.coursera.org/search?query=', pkg: 'org.coursera.android', desc: 'Cursos de universidades e empresas. Atalho no Navegador Mamute.' },
    { id: 'slack', name: 'Slack', brand: 'slack', category: 'Trabalho', url: 'https://slack.com/', search: 'https://www.google.com/search?q=site%3Aslack.com+', pkg: 'com.Slack', desc: 'Conversas de equipe organizadas por canais. Atalho no Navegador Mamute.' },
    { id: 'trello', name: 'Trello', brand: 'trello', category: 'Trabalho', url: 'https://trello.com/', search: 'https://www.google.com/search?q=site%3Atrello.com+', pkg: 'com.trello', desc: 'Quadros e cartões para organizar projetos. Atalho no Navegador Mamute.' },
    { id: 'teams', name: 'Microsoft Teams', brand: 'teams', category: 'Trabalho', url: 'https://teams.microsoft.com/', search: 'https://www.google.com/search?q=site%3Ateams.microsoft.com+', pkg: 'com.microsoft.teams', desc: 'Reuniões, chats e arquivos da equipe. Atalho no Navegador Mamute.' },
    { id: 'kindle', name: 'Kindle', brand: 'kindle', category: 'Leitura', url: 'https://read.amazon.com/', search: 'https://www.google.com/search?q=site%3Aamazon.com+kindle+', pkg: 'com.amazon.kindle', desc: 'Livros digitais da Amazon. Atalho no Navegador Mamute e na Play Store.' },
    { id: 'wattpad', name: 'Wattpad', brand: 'wattpad', category: 'Leitura', url: 'https://www.wattpad.com/', search: 'https://www.wattpad.com/search/', pkg: 'wp.wattpad', desc: 'Histórias e livros escritos pela comunidade. Atalho no Navegador Mamute.' },
    { id: 'strava', name: 'Strava', brand: 'strava', category: 'Saúde', url: 'https://www.strava.com/', search: 'https://www.google.com/search?q=site%3Astrava.com+', pkg: 'com.strava', desc: 'Corridas, pedaladas e caminhadas registradas. Atalho no Navegador Mamute.' },
    { id: 'nike', name: 'Nike Training Club', brand: 'nike', category: 'Saúde', url: 'https://www.nike.com/ntc-app', search: 'https://www.google.com/search?q=Nike+Training+Club+', pkg: 'com.nike.ntc', desc: 'Treinos em casa guiados por vídeo. Atalho no Navegador Mamute e na Play Store.' },
    { id: 'nubank', name: 'Nubank', brand: 'nubank', category: 'Finanças', url: 'https://nubank.com.br/', search: 'https://www.google.com/search?q=site%3Anubank.com.br+', pkg: 'com.nu.production', desc: 'Conta digital e cartão. Atalho para a área de login no Navegador Mamute.', featured: true },
    { id: 'inter', name: 'Banco Inter', brand: 'inter', category: 'Finanças', url: 'https://inter.co/', search: 'https://www.google.com/search?q=site%3Ainter.co+', pkg: 'br.com.intermedium', desc: 'Conta digital, investimentos e Pix. Atalho no Navegador Mamute.' },
    /* ---- úteis e leves, sem jogos: privacidade, senhas, vídeo, notas, apps livres e trânsito ---- */
    { id: 'signal', name: 'Signal', brand: 'signal', category: 'Comunicação', url: 'https://signal.org/', search: 'https://www.google.com/search?q=site%3Asignal.org+', pkg: 'org.thoughtcrime.securesms', desc: 'Mensagens com criptografia de ponta a ponta. Atalho para o site oficial e a Play Store.' },
    { id: 'bitwarden', name: 'Bitwarden', brand: 'bitwarden', category: 'Produtividade', url: 'https://bitwarden.com/', search: 'https://www.google.com/search?q=site%3Abitwarden.com+', pkg: 'com.x8bit.bitwarden', desc: 'Cofre de senhas livre e gratuito. Atalho para o site oficial e a Play Store.' },
    { id: 'vlc', name: 'VLC', brand: 'vlc', category: 'Vídeo', url: 'https://www.videolan.org/vlc/', search: 'https://www.google.com/search?q=site%3Avideolan.org+', pkg: 'org.videolan.vlc', desc: 'Reprodutor de vídeo e áudio livre, abre quase todo formato. Atalho e Play Store.' },
    { id: 'obsidian', name: 'Obsidian', brand: 'obsidian', category: 'Produtividade', url: 'https://obsidian.md/', search: 'https://www.google.com/search?q=site%3Aobsidian.md+', pkg: 'md.obsidian', desc: 'Notas em Markdown guardadas nos seus arquivos. Atalho para o site oficial e a Play Store.' },
    { id: 'fdroid', name: 'F-Droid', brand: 'fdroid', category: 'Utilidades', url: 'https://f-droid.org/', search: 'https://search.f-droid.org/?q=', pkg: 'org.fdroid.fdroid', desc: 'Loja de apps livres e de código aberto para Android. Pesquisa e abre no navegador.' },
    { id: 'waze', name: 'Waze', brand: 'waze', category: 'Utilidades', url: 'https://www.waze.com/', search: 'https://www.google.com/search?q=site%3Awaze.com+', pkg: 'com.waze', desc: 'Trânsito e rotas em tempo real. Atalho para o site oficial e a Play Store.' },
  ];
  /* Apps de jogos removidos do Mamute OS: mesmo se já estiverem instalados
     de uma versão anterior, não voltam a ser registrados/abertos (continuam
     listados em Instalados só para poder desinstalar e apagar os dados). */
  const REMOVED_GAMES = { steam: 1, roblox: 1, minecraft: 1, freefire: 1 };
  const byId = (id) => CATALOG.find((a) => a.id === id) || null;
  /* v2.1.0: abre links respeitando o Ajustes → Navegador (integrado x externo). */
  function openSmart(url, opts) {
    try { if (window.Desktop && typeof Desktop.openLink === 'function') return Desktop.openLink(url, opts || {}); } catch (e) {}
    try { Native.openUrl(url); } catch (e) {}
  }
  const appId = (id) => 'storeapp:' + id;
  const appDir = (id) => FS.join(DIR, id + '.app');
  const dataDir = (id) => FS.join(FS.home(), 'Library/Application Support', id);
  const bytes = (n) => {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return n.toFixed(n >= 10 ? 0 : 1).replace('.', ',') + ' ' + u[i];
  };

  function readManifest(id) {
    const r = FS.read(FS.join(appDir(id), 'app.json'));
    if (!r || !r.ok) return null;
    try { return JSON.parse(r.data); } catch (e) { return null; }
  }
  function isInstalled(id) { return !!readManifest(id); }
  function installed() {
    const out = [];
    const r = FS.list(DIR);
    if (!r || !r.ok) return out;
    r.entries.forEach((e) => {
      if (!e.dir || !e.name.endsWith('.app')) return;
      const id = e.name.slice(0, -4);
      const m = readManifest(id);
      if (m) out.push(m);
    });
    return out;
  }
  function sizeOf(id) {
    let s = 0;
    [appDir(id), dataDir(id)].forEach((p) => { const r = FS.usage(p); if (r && r.ok) s += Number(r.size) || 0; });
    return s;
  }
  function log(text) {
    try {
      const p = '/System/Logs/loja.log';
      const old = FS.read(p);
      FS.write(p, (old && old.ok ? old.data : '') + `[${new Date().toISOString()}] ${text}\n`);
    } catch (e) {}
  }

  function register(m) {
    if (REMOVED_GAMES[m.id]) return;
    const def = byId(m.id) || { id: m.id, name: m.name, brand: 'store', category: 'Aplicativos', url: m.url, desc: 'Aplicativo instalado pela Loja Mamute.' };
    const id = appId(m.id);
    registerApp({
      id, name: def.name, icon: 'brand:' + def.brand, w: 0.9, h: 0.86, minW: 300, minH: 280, top: 0.2, singleton: true,
      menus(win) {
        return [{ title: 'Arquivo', items: [
          { label: 'Abrir no Navegador Mamute', icon: 'globe', action: () => openSmart(def.url) },
          { label: 'Abrir no navegador externo', icon: 'share', action: () => openSmart(def.url, { external: true }) },
          { label: 'Abrir pasta do app', icon: 'folder', action: () => WM.open('finder', { path: appDir(m.id) }) },
          { sep: true },
          { label: 'Desinstalar ' + def.name + '…', icon: 'trash', danger: true, action: () => confirmUninstall(m.id, win) },
        ] }, { title: 'Janela', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }];
      },
      mount(body, win) {
        body.innerHTML = `<section class="app-root storeapp" data-app="${U.esc(m.id)}">
          <header class="sa-head">
            <div class="sa-ico">${Icons.brand(def.brand)}</div>
            <div class="sa-txt"><span class="sa-eyebrow">Loja Mamute · ${U.esc(def.category)}</span><h2>${U.esc(def.name)}</h2><p>${U.esc(def.desc)}</p></div>
            <button class="btn primary sa-open" type="button">${Icons.sym('globe')} Abrir no Navegador Mamute</button>
            <button class="btn sa-openx" type="button" title="Abrir no navegador externo">${Icons.sym('share')}</button>
          </header>
          <div class="sa-body">
            <div class="sa-card sa-search">
              <label for="sa-q">Pesquisar no ${U.esc(def.name)}</label>
              <div class="sa-searchrow"><input id="sa-q" type="search" placeholder="Digite o que procura…" autocomplete="off"><button class="btn sa-go" type="button">Pesquisar</button></div>
              <small>A pesquisa abre no Navegador Mamute (ou no navegador externo, conforme Ajustes → Navegador).</small>
            </div>
            <div class="sa-card sa-info">
              <div><span>Pasta do app</span><b>${U.esc(appDir(m.id))}</b></div>
              <div><span>Espaço usado</span><b class="sa-size">${bytes(sizeOf(m.id))}</b></div>
              <div><span>Dados</span><b>${U.esc(dataDir(m.id))}</b></div>
              <div><span>Origem</span><b>Loja Mamute (Mamute OS)</b></div>
            </div>
            <div class="sa-actions">
              ${def.pkg ? `<button class="btn sa-play" type="button">${Icons.sym('store')} Abrir na Play Store</button>` : ''}
              <button class="btn sa-folder" type="button">${Icons.sym('folder')} Abrir pasta</button>
              <button class="btn danger sa-uninstall" type="button">${Icons.sym('trash')} Desinstalar</button>
            </div>
            <p class="sa-note">${Icons.sym('info')} O ${U.esc(def.name)} instalado pela Loja Mamute é um atalho local: o site oficial abre no navegador. A pasta do app e os dados dele ficam dentro do Mamute OS e são apagados de verdade ao desinstalar.</p>
          </div>
        </section>`;
        const q = (s) => body.querySelector(s);
        q('.sa-open').onclick = () => openSmart(def.url);
        if (q('.sa-openx')) q('.sa-openx').onclick = () => openSmart(def.url, { external: true });
        const go = () => { const v = q('#sa-q').value.trim(); if (v) openSmart((def.search || 'https://www.google.com/search?q=') + encodeURIComponent(v)); else UI.toast('Digite algo para pesquisar'); };
        q('.sa-go').onclick = go;
        q('#sa-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        if (q('.sa-play')) q('.sa-play').onclick = () => Native.openPlayStore(def.pkg);
        q('.sa-folder').onclick = () => WM.open('finder', { path: appDir(m.id) });
        q('.sa-uninstall').onclick = () => confirmUninstall(m.id, win);
        WM.setTitle(win, def.name);
        return {};
      },
    });
  }

  function init() {
    installed().forEach(register);
  }

  function install(id) {
    const def = byId(id);
    if (!def) return { ok: false, error: 'App não encontrado no catálogo' };
    if (isInstalled(id)) return { ok: true, already: true, manifest: readManifest(id) };
    FS.ensureDir(DIR);
    const dir = appDir(id);
    FS.mkdir(dir);
    FS.mkdir(FS.join(dir, 'Dados'));
    const manifest = {
      id: def.id, name: def.name, version: '1.0', category: def.category,
      publisher: 'Loja Mamute', url: def.url, search: def.search || '', pkg: def.pkg || '',
      installedAt: Date.now(), format: 'mamute-app',
    };
    FS.write(FS.join(dir, 'app.json'), JSON.stringify(manifest, null, 2));
    FS.write(FS.join(dir, 'Leia-me.txt'), `${def.name} — instalado pela Loja Mamute\n\nEsta pasta faz parte do Mamute OS e guarda o app e seus dados.\nPasta de dados: ${dataDir(id)}\nSite oficial: ${def.url}\n\nAo desinstalar, esta pasta e os dados são apagados do aparelho.\n`);
    FS.ensureDir(FS.home() + '/Library/Application Support');
    FS.ensureDir(dataDir(id));
    FS.write(FS.join(dataDir(id), 'config.json'), JSON.stringify({ app: id, installedAt: manifest.installedAt, favoritos: [], recentes: [] }, null, 2));
    register(manifest);
    log(`Instalou ${def.name} (${dir})`);
    Bus.emit('apps', { action: 'install', id });
    return { ok: true, manifest };
  }

  function uninstall(id) {
    const def = byId(id) || { name: id };
    const dir = appDir(id);
    const ddir = dataDir(id);
    const before = sizeOf(id);
    const a = FS.rm(dir);
    const b = FS.rm(ddir);
    const ok = (a && a.ok) && (!FS.exists(ddir) || (b && b.ok));
    if (!ok) return { ok: false, error: (a && a.error) || (b && b.error) || 'Não foi possível apagar' };
    const aid = appId(id);
    try { WM.byApp(aid).forEach((w) => WM.close(w)); } catch (e) {}
    delete AppRegistry[aid];
    log(`Desinstalou ${def.name} (${dir}) — ${bytes(before)} liberados`);
    Bus.emit('apps', { action: 'uninstall', id });
    return { ok: true, freed: before, removed: !FS.exists(dir) };
  }

  function confirmUninstall(id, win) {
    const def = byId(id) || { name: id };
    const size = sizeOf(id);
    UI.sheet({
      title: 'Desinstalar ' + def.name + '?',
      message: `A pasta ${appDir(id)} e os dados do app (${bytes(size)}) serão apagados do Mamute OS agora. Esta ação não pode ser desfeita.`,
      confirmLabel: 'Desinstalar', danger: true,
    }).then((ok) => {
      if (!ok) return;
      const r = uninstall(id);
      if (r.ok) {
        UI.toast(`${def.name} desinstalado · ${bytes(r.freed)} liberados`, 2600);
        if (win && WM.byApp(appId(id)).includes(win)) WM.close(win);
      } else UI.toast('Não foi possível desinstalar: ' + (r.error || ''), 2600);
    });
  }

  /* ---------------------------------------------------------------- Loja UI */
  registerApp({
    id: 'store', name: 'Loja Mamute', icon: 'store', w: 0.97, h: 0.94, minW: 320, minH: 360, top: 0.12, singleton: true,
    menus(win) {
      return [{ title: 'Loja', items: [
        { label: 'Abrir pasta Aplicativos', icon: 'folder', action: () => WM.open('finder', { path: DIR }) },
        { label: 'Ver apps instalados', icon: 'grid', action: () => { const w = WM.byApp('store')[0]; if (w && w.inst && w.inst.tab) w.inst.tab('installed'); } },
        { sep: true },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount(body, win) {
      const st = { tab: 'explore', cat: 'Todos', q: '', detail: null };
      body.innerHTML = `<section class="app-root store-app">
        <header class="st-head">
          <div class="st-brand">${Icons.app('store')}<div><h2>Loja Mamute <i class="st-v2">2.0</i></h2><span>${CATALOG.length} apps e atalhos para o Mamute OS · instalados na pasta Aplicativos</span></div></div>
          <div class="st-search">${Icons.sym('search')}<input type="search" placeholder="Pesquisar apps" aria-label="Pesquisar apps" autocomplete="off"></div>
        </header>
        <nav class="st-tabs">
          <button data-tab="explore" class="on">Explorar</button>
          <button data-tab="mamute">Do Mamute</button>
          <button data-tab="installed">Instalados <i class="st-count">0</i></button>
          <span class="st-spacer"></span>
          <span class="st-loc">${Icons.sym('folder')} /Aplicativos</span>
        </nav>
        <div class="st-cats"></div>
        <div class="st-grid" aria-live="polite"></div>
        <footer class="st-foot"><span class="st-foot-info"></span></footer>
      </section>`;
      const q = (s) => body.querySelector(s);
      const grid = q('.st-grid'), cats = q('.st-cats');
      const catsList = ['Todos', 'Destaques', ...Array.from(new Set(CATALOG.map((a) => a.category)))];
      function renderCats() {
        cats.innerHTML = st.tab === 'explore' ? catsList.map((c) => `<button class="st-cat${c === st.cat ? ' on' : ''}" data-cat="${U.esc(c)}">${U.esc(c)}</button>`).join('') : '';
      }
      function detailHtml(a) {
        const inst = isInstalled(a.id);
        const size = inst ? bytes(sizeOf(a.id)) : '';
        return `<div class="st-detail" data-id="${U.esc(a.id)}">
          <button class="btn sm st-back" data-act="back">${Icons.sym('chevronLeft')} Voltar para a Loja</button>
          <div class="st-d-hero">
            <div class="st-d-ico">${Icons.brand(a.brand || 'store')}</div>
            <div class="st-d-tx">
              <span class="st-d-cat">${U.esc(a.category || 'Aplicativos')} · Loja Mamute${a.featured ? ' · Destaque' : ''}</span>
              <b>${U.esc(a.name)}</b>
              <p>${U.esc(a.desc || '')}</p>
              <div class="st-d-act">${inst
                ? `${REMOVED_GAMES[a.id] ? '' : '<button class="btn sm st-open" data-act="open">Abrir</button>'}<button class="btn sm danger st-del" data-act="uninstall">Desinstalar</button>`
                : `<button class="btn sm primary st-inst" data-act="install">${Icons.sym('download')} Instalar na Loja</button>`}</div>
            </div>
          </div>
          <div class="st-d-info">
            <div><span>Como funciona</span><b>Atalho local que abre ${U.esc(a.name)} no Navegador Mamute (ou no externo, conforme os Ajustes)</b></div>
            <div><span>Pasta após instalar</span><b>${U.esc(appDir(a.id))}</b></div>
            <div><span>Espaço usado</span><b>${inst ? size : 'poucos KB (só o atalho e a configuração)'}</b></div>
            <div><span>Site oficial</span><b>${U.esc(a.url)}</b></div>
          </div>
          <p class="sa-note">${Icons.sym('info')} A Loja Mamute não baixa nem executa apps de terceiros: instalar cria de verdade a pasta do app e os dados dele dentro da pasta Mamute OS, e o ícone aparece no Launchpad e no Dock. Desinstalar apaga tudo isso do aparelho.</p>
        </div>`;
      }
      function render() {
        const cur = st.detail ? (byId(st.detail) || installed().find((m) => m.id === st.detail)) : null;
        if (st.detail && cur) { grid.innerHTML = detailHtml(cur); grid.classList.add('st-detail-wrap'); q('.st-foot-info').textContent = 'Detalhes de ' + (cur.name || cur.id); return; }
        st.detail = null; grid.classList.remove('st-detail-wrap');
        /* Uma leitura só dos instalados por render (antes: installed() era
           chamado de novo na lista e isInstalled() lia app.json por cartão —
           dezenas de leituras a cada tecla da busca em celular fraco). */
        const instList = installed();
        const instIds = new Set(instList.map((m) => m.id));
        q('.st-count').textContent = String(instList.length);
        if (st.tab === 'mamute') {
          const skip = { update: 1, setup: 1 };
          const nat = Object.values(window.AppRegistry || {}).filter((d) => d && d.id && String(d.id).indexOf('storeapp:') !== 0 && !skip[d.id])
            .filter((d) => !st.q || (d.name + ' ' + d.id).toLowerCase().includes(st.q))
            .sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
          q('.st-foot-info').textContent = nat.length + ' apps feitos pelo Mamute OS · toque para abrir (já vêm instalados)';
          if (!nat.length) { grid.innerHTML = `<div class="st-empty">${Icons.app('store')}<b>Nada encontrado</b><span>Tente outro nome.</span></div>`; return; }
          grid.innerHTML = nat.map((d) => `<article class="st-card st-card-native" data-nid="${U.esc(d.id)}">
            <div class="st-card-ico">${Icons.app(d.icon || d.id)}</div>
            <div class="st-card-txt"><b>${U.esc(d.name)}</b><span class="st-card-cat">App nativo do Mamute OS · sem custo, sem anúncios</span><p>Feito para o Mamute OS: abre na hora, funciona sem internet e guarda os dados só neste aparelho.</p></div>
            <div class="st-card-act"><button class="btn sm primary" data-act="native-open" data-nid="${U.esc(d.id)}">Abrir</button></div>
          </article>`).join('');
          return;
        }
        const list = st.tab === 'installed' ? instList.map((m) => byId(m.id) || m).filter(Boolean) : CATALOG.filter((a) => (st.cat === 'Todos' || (st.cat === 'Destaques' ? a.featured : a.category === st.cat)) && (!st.q || (a.name + ' ' + a.category + ' ' + a.desc).toLowerCase().includes(st.q)));
        q('.st-foot-info').textContent = st.tab === 'installed'
          ? 'Desinstalar apaga de verdade a pasta do app e os dados dentro do Mamute OS.'
          : 'Toque em Instalar para criar a pasta do app em /Aplicativos. Tudo fica dentro do Mamute OS.';
        if (!list.length) {
          grid.innerHTML = `<div class="st-empty">${Icons.app('store')}<b>${st.tab === 'installed' ? 'Nenhum app instalado ainda' : 'Nada encontrado'}</b><span>${st.tab === 'installed' ? 'Vá em Explorar e instale um app.' : 'Tente outro nome ou categoria.'}</span></div>`;
          return;
        }
        grid.innerHTML = list.map((a) => {
          const inst = instIds.has(a.id);
          const size = inst ? bytes(sizeOf(a.id)) : '';
          return `<article class="st-card${inst ? ' inst' : ''}" data-id="${U.esc(a.id)}">
            <div class="st-card-ico">${Icons.brand(a.brand || 'store')}</div>
            <div class="st-card-txt"><b>${U.esc(a.name)}${a.featured ? '<i class="st-feat">Destaque</i>' : ''}</b><span class="st-card-cat">${U.esc(a.category || 'Aplicativos')}${inst ? ' · ' + size : ''}</span><p>${U.esc(a.desc || '')}</p></div>
            <div class="st-card-act">${inst
              ? `${REMOVED_GAMES[a.id] ? '' : '<button class="btn sm st-open" data-act="open">Abrir</button>'}<button class="btn sm danger st-del" data-act="uninstall">Desinstalar</button>`
              : `<button class="btn sm primary st-inst" data-act="install">${Icons.sym('download')} Instalar</button>`}</div>
          </article>`;
        }).join('');
      }
      function refresh() { renderCats(); render(); }
      function tab(t) { st.tab = t; q('.st-tabs').querySelectorAll('button[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t)); refresh(); }
      q('.st-tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) tab(b.dataset.tab); });
      let searchTimer = 0;
      q('.st-search input').addEventListener('input', (e) => {
        st.q = e.target.value.trim().toLowerCase();
        clearTimeout(searchTimer);
        searchTimer = setTimeout(render, 90); /* junta teclas rápidas num render só */
      });
      cats.addEventListener('click', (e) => { const b = e.target.closest('.st-cat'); if (!b) return; st.cat = b.dataset.cat; refresh(); });
      grid.addEventListener('click', (e) => {
        const nat = e.target.closest('[data-nid]');
        if (nat) { const nid = nat.dataset.nid; WM.open(nid); U.haptic(6); return; }
        const b = e.target.closest('button[data-act]');
        if (!b) {
          const card0 = e.target.closest('.st-card');
          if (card0 && card0.dataset.id) { st.detail = card0.dataset.id; render(); U.haptic(5); }
          return;
        }
        const card = b.closest('.st-card[data-id], .st-detail[data-id]'); const id = card ? card.dataset.id : '';
        const act = b.dataset.act;
        if (act === 'back') { st.detail = null; render(); return; }
        if (act === 'install') {
          b.disabled = true; b.textContent = 'Instalando…';
          setTimeout(() => {
            const r = install(id);
            if (r.ok) { UI.toast(`${(byId(id) || {}).name || id} instalado em /Aplicativos`, 2200); U.haptic(12); }
            else UI.toast('Falha ao instalar: ' + (r.error || ''), 2600);
            refresh();
          }, 260);
        } else if (act === 'open') {
          if (REMOVED_GAMES[id]) { UI.toast('App de jogo removido do Mamute OS. Desinstale para apagar os dados.', 2400); return; }
          WM.open(appId(id));
        } else if (act === 'uninstall') {
          confirmUninstall(id, null);
        }
      });
      const onApps = () => { if (!WM.byApp('store').includes(win)) return; refresh(); };
      /* v2.0.0: o botão voltar do cabeçalho da Loja também fecha os detalhes */
      q('.st-brand').addEventListener('click', () => { if (st.detail) { st.detail = null; render(); } });
      Bus.on('apps', onApps);
      const onFs = (d) => { if (d && (d.path === DIR || String(d.path).startsWith(DIR))) refresh(); };
      Bus.on('fs', onFs);
      refresh();
      WM.setTitle(win, 'Loja Mamute');
      return { tab, destroy() { clearTimeout(searchTimer); Bus.off('apps', onApps); Bus.off('fs', onFs); } };
    },
  });

  return { CATALOG, DIR, byId, appDir, dataDir, appId, isInstalled, installed, sizeOf, bytes, init, install, uninstall, confirmUninstall, readManifest };
})();
window.StoreApps = StoreApps;
