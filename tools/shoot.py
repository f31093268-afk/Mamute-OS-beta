#!/usr/bin/env python3
"""Screenshot harness for the Mamute web UI (headless Chromium via Playwright).

Usage: shoot.py [name ...]
Each scenario: (name, query, wait_ms, js, width, height, dsf)
"""
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "/workspace/abc/tools/shots"
VIDEO = "/workspace/abc/tools/fixtures/teste-cinema.webm"
os.makedirs(OUT, exist_ok=True)

# js runs after the page has loaded and the query-driven preview hooks fired.
SCENARIOS = [
    # (name, query, wait_ms, js, w, h, dsf)
    ("01-boot", "", 900, "", 844, 390, 2),
    ("02-lock", "?skipboot=1&nofirst=1&lock=1", 1200, "", 844, 390, 2),
    ("03-desktop", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 844, 390, 2),
    ("04-desktop-light", "?skipboot=1&unlock=1&nofirst=1&theme=light&wall=sonoma", 1400, "", 844, 390, 2),
    ("05-terminal", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=neofetch;ls -la", 1600, "", 844, 390, 2),
    ("06-finder", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1400, "", 844, 390, 2),
    ("07-notes", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "", 844, 390, 2),
    ("07b-notes-edit", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "document.querySelector('.nt-item').click();", 844, 390, 2),
    ("08-calculator", "?skipboot=1&unlock=1&nofirst=1&open=calculator", 1400, "", 844, 390, 2),
    ("09-calendar", "?skipboot=1&unlock=1&nofirst=1&open=calendar", 1400, "", 844, 390, 2),
    ("10-music", "?skipboot=1&unlock=1&nofirst=1&open=music", 1400, "", 844, 390, 2),
    ("11-photos", "?skipboot=1&unlock=1&nofirst=1&open=photos", 1400, "", 844, 390, 2),
    ("12-about", "?skipboot=1&unlock=1&nofirst=1&open=about", 1500, "", 844, 390, 2),
    ("13-settings-appearance", "?skipboot=1&unlock=1&nofirst=1&open=settings", 1400, "", 844, 390, 2),
    ("14-settings-wallpaper", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=wallpaper", 1500, "", 844, 390, 2),
    ("15-settings-user", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=user", 1400, "", 844, 390, 2),
    ("16-settings-about", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=about", 1600, "", 844, 390, 2),
    ("17-settings-storage", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=storage", 1500, "", 844, 390, 2),
    ("18-settings-privacy", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=privacy", 1400, "", 844, 390, 2),
    ("18b-settings-privacy-voice", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=privacy", 1400, "document.querySelector('.st-panes').scrollTop = 9999;", 844, 390, 2),
    ("19-update-idle", "?skipboot=1&unlock=1&nofirst=1&open=update", 1400, "", 844, 390, 2),
    ("20-update-available", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1&update=1", 2600, "", 844, 390, 2),
    ("21-launchpad", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1300, "", 844, 390, 2),
    ("22-spotlight", "?skipboot=1&unlock=1&nofirst=1&spotlight=1", 1300, "const i=document.getElementById('sp-input'); i.value='term'; i.dispatchEvent(new Event('input'));", 844, 390, 2),
    ("23-control-center", "?skipboot=1&unlock=1&nofirst=1&cc=1", 1300, "", 844, 390, 2),
    ("24-textedit", "?skipboot=1&unlock=1&nofirst=1&open=textedit", 1400, "", 844, 390, 2),
    ("25-desktop-640", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 640, 360, 2),
    ("26-about-640", "?skipboot=1&unlock=1&nofirst=1&open=about", 1500, "", 640, 360, 2),
    ("27-update-640", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1&update=1", 2600, "", 640, 360, 2),
    ("28-sheet-rename", "?skipboot=1&unlock=1&nofirst=1&open=notes&sheet=rename", 1500, "", 844, 390, 2),
    ("29-notes-edit", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "document.querySelector('.nt-item').click();", 844, 390, 2),
    ("30-update-checking", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1", 900, "document.querySelector('.up-actions .btn.primary').click();", 844, 390, 2),
    ("31-clock", "?skipboot=1&unlock=1&nofirst=1&open=clock", 1500, "", 844, 390, 2),
    ("32-monitor", "?skipboot=1&unlock=1&nofirst=1&open=system-monitor", 1500, "", 844, 390, 2),
    ("33-disk", "?skipboot=1&unlock=1&nofirst=1&open=disk-utility", 1500, "", 844, 390, 2),
    ("34-cinema-poster", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1500, "", 844, 390, 2),
    ("35-cinema-playing", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 844, 390, 2),
    ("36-cinema-idle", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 844, 390, 2),
    ("37-launchpad-640", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1300, "", 640, 360, 2),
    ("38-cinema-640", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 640, 360, 2),
    ("39-calculator-light", "?skipboot=1&unlock=1&nofirst=1&open=calculator&theme=light&wall=mar", 1400, "", 844, 390, 2),
    ("40-settings-password", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=user", 1400, "Store.setMany({password:'2468', passwordEnabled:true}); WM.close(WM.focused()); WM.open('settings',{pane:'user'});", 844, 390, 2),
    ("41-lock-password", "?skipboot=1&nofirst=1&lock=1", 1200, "Store.setMany({password:'2468', passwordEnabled:true}); Desktop.lock();", 844, 390, 2),
    # ---- 1.3.0 ----
    ("42-setup-1-boas-vindas", "?skipboot=1&unlock=1&setup=1&step=0", 900, "", 844, 390, 2),
    ("43-setup-2-perfil", "?skipboot=1&unlock=1&setup=1&step=1", 900, "const n=document.getElementById('su-name'); n.value='Ana'; n.dispatchEvent(new Event('input',{bubbles:true}));", 844, 390, 2),
    ("44-setup-3-visual", "?skipboot=1&unlock=1&setup=1&step=2", 900, "", 844, 390, 2),
    ("45-setup-4-senha", "?skipboot=1&unlock=1&setup=1&step=3", 900, "", 844, 390, 2),
    ("46-setup-5-privacidade", "?skipboot=1&unlock=1&setup=1&step=4", 900, "", 844, 390, 2),
    ("47-loja-explorar", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "", 844, 390, 2),
    ("48-loja-instalados", "?skipboot=1&unlock=1&nofirst=1&open=store", 1300, "StoreApps.install('discord'); StoreApps.install('spotify'); WM.close(WM.focused()); WM.open('store'); setTimeout(() => document.querySelector('.st-tabs [data-tab=\"installed\"]').click(), 250);", 844, 390, 2),
    ("49-loja-app-instalado", "?skipboot=1&unlock=1&nofirst=1&open=store", 1300, "StoreApps.install('discord'); WM.close(WM.focused()); WM.open('storeapp:discord');", 844, 390, 2),
    ("50-freefall", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1600, "", 844, 390, 2),
    ("51-freefall-dry-run", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1300, "const t=document.getElementById('ff-text'); t.value='abra o terminal'; document.querySelector('.ff-run').click();", 844, 390, 2),
    ("52-freefall-guide", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1300, "document.querySelector('.ff-mode[data-mode=\"guide\"]').click(); const t=document.getElementById('ff-text'); t.value='abra o terminal'; document.querySelector('.ff-run').click();", 844, 390, 2),
    ("53-ajustes-aparelho", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=device", 1500, "", 844, 390, 2),
    ("54-ajustes-ia-freefall", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=ai", 1500, "", 844, 390, 2),
    ("55-terminal-sysinfo", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=sysinfo;free -h;df -h", 1800, "", 844, 390, 2),
    ("56-terminal-pkg", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=pkg list;pkg search disc", 1700, "", 844, 390, 2),
    ("57-monitor-130", "?skipboot=1&unlock=1&nofirst=1&open=system-monitor", 1500, "", 844, 390, 2),
    ("58-disco-130", "?skipboot=1&unlock=1&nofirst=1&open=disk-utility", 1500, "", 844, 390, 2),
    ("59-fotos-130", "?skipboot=1&unlock=1&nofirst=1&open=photos", 1500, "", 844, 390, 2),
    ("60-desktop-740", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 740, 360, 2),
    ("61-desktop-915", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 915, 412, 2),
    ("62-desktop-tablet", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 1024, 640, 2),
    ("63-loja-640", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "", 640, 360, 2),
    ("64-freefall-640", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1500, "", 640, 360, 2),
    ("65-genie-minimizando", "?skipboot=1&unlock=1&nofirst=1&open=finder&slowgenie=1", 1300, "document.querySelector('.win .tl.min').click();", 844, 390, 2),
    # ---- 1.4.0 ----
    ("66-desktop-aurora", "?skipboot=1&unlock=1&nofirst=1&wall=aurora", 1600, "", 844, 390, 2),
    ("67-viewer-zip", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/pacote-exemplo.zip", 1700, "", 844, 390, 2),
    ("68-viewer-exe", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/programa-windows.exe", 1700, "", 844, 390, 2),
    ("69-viewer-dmg", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/instalador-mac.dmg", 1700, "", 844, 390, 2),
    ("70-viewer-pdf", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/relatorio-exemplo.pdf", 2000, "", 844, 390, 2),
    ("71-viewer-svg", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/desenho.svg", 1700, "", 844, 390, 2),
    ("72-viewer-wav", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/som-exemplo.wav", 1700, "", 844, 390, 2),
    ("73-viewer-codigo", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/script-linux.sh", 1700, "", 844, 390, 2),
    ("74-snap-lado-a-lado", "?skipboot=1&unlock=1&nofirst=1&open=notes&snap=left", 1400, "WM.open('calculator'); const c = WM.byApp('calculator')[0]; WM.snap(c, 'right', true); WM.focus(WM.byApp('notes')[0], true);", 844, 390, 2),
    ("75-missao", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1300, "WM.open('notes'); WM.open('calculator'); WM.open('terminal'); setTimeout(() => Desktop.openMission(), 500);", 844, 390, 2),
    ("76-ajustes-consumo-zero", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=free", 1600, "", 844, 390, 2),
    ("77-ajustes-escala", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=scale", 1600, "", 844, 390, 2),
    ("78-ajustes-backup", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=backup", 1600, "", 844, 390, 2),
    ("79-ajustes-perfis", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=profiles", 1600, "", 844, 390, 2),
    ("80-ajustes-acessibilidade", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=access", 1600, "", 844, 390, 2),
    ("81-ajustes-energia", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=power", 1600, "", 844, 390, 2),
    ("82-central-notificacoes", "?skipboot=1&unlock=1&nofirst=1", 1500, "setTimeout(() => { UI.notify({ title: 'Backup concluído', text: '12 arquivos salvos em Documentos/Backups Mamute', icon: Icons.app('settings'), timeout: 0 }); UI.notify({ title: 'Mamute Cloud local', text: 'Cópia feita na pasta Mamute Cloud deste aparelho', icon: Icons.sym('harddrive'), timeout: 0 }); setTimeout(() => Desktop.openNotifCenter(), 120); }, 60);", 844, 390, 2),
    ("83-terminal-arquivos", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=file ~/Documentos/Exemplos/programa-windows.exe;file ~/Documentos/Exemplos/instalador-mac.dmg;hexdump -n 16 ~/Documentos/Exemplos/pacote-linux.deb", 1900, "", 844, 390, 2),
    ("84-desktop-multitarefa", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1300, "WM.open('notes'); WM.open('calculator'); WM.open('terminal'); setTimeout(() => WM.arrange('cascade'), 600);", 844, 390, 2),
    ("85-tema-personalizado", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=appearance", 1600, "Store.setMany({ accent: 'custom', accentCustom: '#ff2d92' });", 844, 390, 2),
    ("86-escala-130", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=appearance", 1600, "Store.setMany({ uiScale: 130, fontScale: 112 });", 844, 390, 2),
    ("87-viewer-zip-640", "?skipboot=1&unlock=1&nofirst=1&open=viewer&file=/Users/usuario/Documentos/Exemplos/pacote-exemplo.zip", 1700, "", 640, 360, 2),
    ("88-snap-640", "?skipboot=1&unlock=1&nofirst=1&open=notes&snap=left", 1400, "WM.open('calculator'); const c = WM.byApp('calculator')[0]; WM.snap(c, 'right', true); WM.focus(WM.byApp('notes')[0], true);", 640, 360, 2),
    ("89-desktop-aurora-640", "?skipboot=1&unlock=1&nofirst=1&wall=aurora", 1600, "", 640, 360, 2),
    ("91-security-visao-geral", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, "", 844, 390, 2),
    ("92-security-firewall", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="fw"]').click(); setTimeout(() => { document.querySelector('.win[data-app="security"] .sec-row[data-pkg="com.instagram.android"]').click(); setTimeout(() => { const b = document.querySelector('.win[data-app="security"] [data-act="fw-on"]'); if (b) b.click(); }, 350); }, 450);''', 844, 390, 2),
    ("93-security-scanner", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="scan"]').click(); setTimeout(() => { const b = document.querySelector('.win[data-app="security"] [data-act="scan"]'); if (b) b.click(); }, 450);''', 844, 390, 2),
    ("94-security-cofre", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="vault"]').click();''', 844, 390, 2),
    ("95-security-apps", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="apps"]').click();''', 844, 390, 2),
    ("96-tromba", "?skipboot=1&unlock=1&nofirst=1&tromba=1", 1500, "", 844, 390, 2),
    ("97-tema-mamute", "?skipboot=1&unlock=1&nofirst=1", 1500, "Store.setMany({ skin: 'mamute', dark: false });", 844, 390, 2),
    ("98-freefall-offline", "?skipboot=1&unlock=1&nofirst=1", 1500, "Store.setMany({ aiProvider: 'offline', aiMode: 'dry' }); setTimeout(() => { WM.open('freefall'); setTimeout(() => { const i = document.querySelector('#ff-text'); i.value = 'criar nota Lista de compras'; i.dispatchEvent(new Event('input', {bubbles: true})); document.querySelector('.ff-run').click(); }, 800); }, 300);", 844, 390, 2),
    ("99-monitor-tarefas", "?skipboot=1&unlock=1&nofirst=1", 1500, "WM.open('notes'); WM.open('calculator'); WM.open('terminal'); setTimeout(() => WM.open('system-monitor'), 500); setTimeout(() => { const el = document.querySelector('.win[data-app=\\'system-monitor\\'] .xs-tasks'); if (el) el.scrollIntoView({ block: 'center' }); }, 1500);", 844, 390, 2),
    ("100-notificacoes-android", "?skipboot=1&unlock=1&nofirst=1&notifcenter=1", 1600, '''setTimeout(() => { const b = document.querySelector('#notif-center [data-nc="and-on"]'); if (b) b.click(); }, 350);''', 844, 390, 2),
    ("101-retrato", "?skipboot=1&unlock=1&nofirst=1", 1500, "Store.set('allowPortrait', true);", 390, 844, 2),
    ("102-security-firewall-640", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="fw"]').click(); setTimeout(() => { document.querySelector('.win[data-app="security"] .sec-row[data-pkg="com.instagram.android"]').click(); setTimeout(() => { const b = document.querySelector('.win[data-app="security"] [data-act="fw-on"]'); if (b) b.click(); }, 350); }, 450);''', 640, 360, 2),
    ("103-tema-mamute-640", "?skipboot=1&unlock=1&nofirst=1", 1500, "Store.setMany({ skin: 'mamute', dark: false });", 640, 360, 2),
    ("104-tromba-640", "?skipboot=1&unlock=1&nofirst=1&tromba=1", 1500, "", 640, 360, 2),
    ("105-security-scanner-640", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, '''document.querySelector('.win[data-app="security"] .sec-tab[data-tab="scan"]').click(); setTimeout(() => { const b = document.querySelector('.win[data-app="security"] [data-act="scan"]'); if (b) b.click(); }, 450);''', 640, 360, 2),
    ("106-widgets-redimensionados", "?skipboot=1&unlock=1&nofirst=1", 1500, "Store.set('wgSize', { clock: { w: 322, h: 100 }, pulse: { w: 250, h: 70 } }); Desktop.renderWidgets();", 844, 390, 2),
    ("107-polimento-640", "?skipboot=1&unlock=1&nofirst=1", 1500, "", 640, 360, 2),
    ("108-loja-polida", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "", 844, 390, 2),
    ("109-central-redefinir", "?skipboot=1&unlock=1&nofirst=1&cc=1", 1500, "Store.set('wgSize', { clock: { w: 300, h: 92 } }); Desktop.renderWidgets(); Desktop.openCC(); Desktop.openCC();", 844, 390, 2),
    # ---- 2.0.0 ----
    ("110-desktop-2.0", "?skipboot=1&unlock=1&nofirst=1", 1600, "", 844, 390, 2),
    ("111-launchpad-2.0", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1500, "", 844, 390, 2),
    ("112-tempo", "?skipboot=1&unlock=1&nofirst=1&open=tempo", 1500, "", 844, 390, 2),
    ("113-conversor", "?skipboot=1&unlock=1&nofirst=1&open=conversor", 1500, "(() => { const i = document.querySelector('.win[data-app=\\'conversor\\'] [data-in=\\'uval\\']'); if (i) { i.value = '1000'; i.dispatchEvent(new Event('input', { bubbles: true })); } })()", 844, 390, 2),
    ("114-qr", "?skipboot=1&unlock=1&nofirst=1&open=qr", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'qr\\']'); const t = w.querySelector('[data-in=\\'txt\\']'); t.value = 'https://github.com/f31093268-afk/Mamute-OS-beta'; t.dispatchEvent(new Event('input', { bubbles: true })); w.querySelector('[data-act=\\'gen\\']').click(); })()", 844, 390, 2),
    ("115-camera", "?skipboot=1&unlock=1&nofirst=1&open=camera", 1600, "", 844, 390, 2),
    ("116-gravador", "?skipboot=1&unlock=1&nofirst=1&open=gravador", 1500, "", 844, 390, 2),
    ("117-cofre", "?skipboot=1&unlock=1&nofirst=1&open=cofre", 1500, "", 844, 390, 2),
    ("118-clima", "?skipboot=1&unlock=1&nofirst=1&open=clima", 1500, "", 844, 390, 2),
    ("119-dicionario", "?skipboot=1&unlock=1&nofirst=1&open=dicionario", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'dicionario\\']'); const i = w.querySelector('[data-in=\\'dq\\']'); if (i) { i.value = 'arquivo'; i.dispatchEvent(new Event('input', { bubbles: true })); } })()", 844, 390, 2),
    ("120-tradutor", "?skipboot=1&unlock=1&nofirst=1&open=tradutor", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'tradutor\\']'); const i = w.querySelector('[data-in=\\'trin\\']'); if (i) { i.value = 'bom dia'; i.dispatchEvent(new Event('input', { bubbles: true })); } })()", 844, 390, 2),
    ("121-rascunho", "?skipboot=1&unlock=1&nofirst=1&open=rascunho", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'rascunho\\']'); w.querySelector('[data-act=\\'new\\']').click(); setTimeout(() => { const t = w.querySelector('[data-in=\\'rstxt\\']'); t.value = 'Comprar leite e pão\\nLigar para a mãe\\nIdeias para o Mamute 2.1'; t.dispatchEvent(new Event('input', { bubbles: true })); }, 250); })()", 844, 390, 2),
    ("122-tarefas", "?skipboot=1&unlock=1&nofirst=1&open=tarefas", 1500, "(() => { const b = document.querySelector('.win[data-app=\\'tarefas\\']'); const i = b.querySelector('[data-in=\\'tfin\\']'); const add = (t) => { i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); b.querySelector('[data-act=\\'add\\']').click(); }; add('Estudar para a prova'); add('Backup das fotos'); setTimeout(() => { const c = b.querySelectorAll('.tf-check'); if (c[1]) c[1].click(); }, 300); })()", 844, 390, 2),
    ("123-contatos", "?skipboot=1&unlock=1&nofirst=1&open=contatos", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'contatos\\']'); const add = (n, p, e) => { w.querySelector('[data-act=\\'add\\']').click(); setTimeout(() => { const L = document.getElementById('sheet-layer'); L.querySelector('[data-f=\\'0\\']').value = n; L.querySelector('[data-f=\\'1\\']').value = p; L.querySelector('[data-f=\\'2\\']').value = e; L.querySelector('[data-act=\\'ok\\']').click(); }, 150); }; add('Ana Souza', '(11) 98888-1234', 'ana@exemplo.com'); setTimeout(() => add('Bruno Lima', '(21) 97777-4321', 'bruno@exemplo.com'), 450); setTimeout(() => { const it = w.querySelector('.ct-item'); if (it) it.click(); }, 900); })()", 844, 390, 2),
    ("124-desenho", "?skipboot=1&unlock=1&nofirst=1&open=desenho", 1500, "", 844, 390, 2),
    ("125-dados", "?skipboot=1&unlock=1&nofirst=1&open=dados", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'dados\\']'); w.querySelector('[data-act=\\'roll\\']').click(); })()", 844, 390, 2),
    ("126-metronomo", "?skipboot=1&unlock=1&nofirst=1&open=metronomo", 1500, "", 844, 390, 2),
    ("127-bussola", "?skipboot=1&unlock=1&nofirst=1&open=bussola", 1500, "", 844, 390, 2),
    ("128-nivel", "?skipboot=1&unlock=1&nofirst=1&open=nivel", 1500, "", 844, 390, 2),
    ("129-security-pin", "?skipboot=1&unlock=1&nofirst=1&open=security", 1700, "document.querySelector('.win[data-app=\\'security\\'] .sec-tab[data-tab=\\'pin\\']').click();", 844, 390, 2),
    ("130-loja-detalhe", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "document.querySelector('.win[data-app=\\'store\\'] .st-cat[data-cat=\\'Destaques\\']').click(); setTimeout(() => { const c = document.querySelector('.win[data-app=\\'store\\'] .st-card'); if (c) c.click(); }, 450);", 844, 390, 2),
    ("131-calc-cientifica", "?skipboot=1&unlock=1&nofirst=1&open=calculator", 1500, "Store.set('calcSci', true); WM.close(WM.focused()); WM.open('calculator'); setTimeout(() => { const w = document.querySelector('.win[data-app=\\'calculator\\']'); ['3', '0'].forEach((d) => w.querySelector('.ck[data-d=\\'' + d + '\\']').click()); w.querySelector('.ck.sci[data-fn=\\'sin\\']').click(); }, 500);", 844, 390, 2),
    ("132-ajustes-dock", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=dock", 1600, "", 844, 390, 2),
    ("133-desktop-640-2.0", "?skipboot=1&unlock=1&nofirst=1", 1500, "", 640, 360, 2),
    ("134-desktop-tablet-2.0", "?skipboot=1&unlock=1&nofirst=1", 1500, "", 1024, 640, 2),
    ("135-ajustes-aparencia", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=appearance", 1600, "", 844, 390, 2),
    ("136-qr-640", "?skipboot=1&unlock=1&nofirst=1&open=qr", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'qr\\']'); const t = w.querySelector('[data-in=\\'txt\\']'); t.value = 'https://github.com/f31093268-afk/Mamute-OS-beta'; t.dispatchEvent(new Event('input', { bubbles: true })); w.querySelector('[data-act=\\'gen\\']').click(); })()", 640, 360, 2),
    ("137-dados-640", "?skipboot=1&unlock=1&nofirst=1&open=dados", 1500, "(() => { const w = document.querySelector('.win[data-app=\\'dados\\']'); w.querySelector('[data-act=\\'roll\\']').click(); })()", 640, 360, 2),
    ("138-desktop-claro", "?skipboot=1&unlock=1&nofirst=1&theme=light&wall=mar", 1500, "", 844, 390, 2),

    # ---- v2.1.0 (2.1.0 / versionCode 9): Navegador, Terminal repaginado, Bluetooth, modos, apps novos, jogos
    ("139-navegador-inicio", "?skipboot=1&unlock=1&nofirst=1&open=navegador", 1600, "", 844, 390, 2),
    ("140-navegador-example", "?skipboot=1&unlock=1&nofirst=1&open=navegador&url=https%3A%2F%2Fexample.com%2F", 3800, "", 844, 390, 2),
    ("141-navegador-bloqueado", "?skipboot=1&unlock=1&nofirst=1&open=navegador&url=https%3A%2F%2Fwww.google.com%2F", 1800, "", 844, 390, 2),
    ("142-terminal-2.1", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=neofetch;ls -la", 1700, "", 844, 390, 2),
    ("143-terminal-abas", "?skipboot=1&unlock=1&nofirst=1&open=terminal", 1500, "(() => { const w = document.querySelector('.win[data-app=terminal]'); w.querySelector('.term-tabadd').click(); setTimeout(() => { const t = w.querySelectorAll('.term-tab'); if (t[1]) t[1].click(); setTimeout(() => { const wi = WM.byApp('terminal')[0]; wi.inst.run('cal 2 2026'); wi.inst.run('seq 1 6 | wc -l'); }, 200); }, 250); })()", 844, 390, 2),
    ("144-ajustes-navegador", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=browser", 1600, "", 844, 390, 2),
    ("145-ajustes-modos", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=modes", 1600, "", 844, 390, 2),
    ("146-bluetooth", "?skipboot=1&unlock=1&nofirst=1&open=bluetooth", 1600, "", 844, 390, 2),
    ("147-modo-foco", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Store.set('focusMode', true); })()", 844, 390, 2),
    ("148-modo-crianca", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Store.set('kidPin', '2468'); Store.set('kidMode', true); })()", 844, 390, 2),
    ("149-protetor", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Desktop.ssShow(); })()", 844, 390, 2),
    ("150-widgets-novos", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Store.set('wgHidden', []); })()", 844, 390, 2),
    ("151-launchpad-2.1", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1600, "", 844, 390, 2),
    ("152-adesivos", "?skipboot=1&unlock=1&nofirst=1&open=adesivos", 1500, "(() => { const w = document.querySelector('.win[data-app=adesivos]'); const add = (t) => { w.querySelector('[data-act=new]').click(); setTimeout(() => { const a = w.querySelector('.ad-ta[data-in=txt]'); if (a) { a.value = t; a.dispatchEvent(new Event('input', { bubbles: true })); } }, 150); }; add('Lembrar do Mamute OS'); setTimeout(() => add('Atualizar para a 2.1'), 450); })()", 844, 390, 2),
    ("153-compras", "?skipboot=1&unlock=1&nofirst=1&open=compras", 1500, "(() => { const w = document.querySelector('.win[data-app=compras]'); const add = (n, q, p) => { w.querySelector('[data-in=cname]').value = n; w.querySelector('[data-in=cqty]').value = q; w.querySelector('[data-in=cprice]').value = p; w.querySelector('[data-act=add]').click(); }; add('Leite', '2', '5.90'); setTimeout(() => add('Pão', '1', '7.50'), 200); setTimeout(() => add('Café', '1', '18.90'), 400); })()", 844, 390, 2),
    ("154-habitos", "?skipboot=1&unlock=1&nofirst=1&open=habitos", 1500, "(() => { const w = document.querySelector('.win[data-app=habitos]'); const add = (n) => { w.querySelector('[data-in=hname]').value = n; w.querySelector('[data-act=add]').click(); }; add('Beber água'); setTimeout(() => add('Caminhar 20 min'), 200); setTimeout(() => { const d = w.querySelectorAll('.hb-day[data-day]'); if (d[3]) d[3].click(); }, 450); })()", 844, 390, 2),
    ("155-pomodoro", "?skipboot=1&unlock=1&nofirst=1&open=pomodoro", 1600, "", 844, 390, 2),
    ("156-financas", "?skipboot=1&unlock=1&nofirst=1&open=financas", 1500, "(() => { const w = document.querySelector('.win[data-app=financas]'); const add = (d, v, c) => { w.querySelector('[data-in=fdesc]').value = d; w.querySelector('[data-in=fval]').value = v; const s = w.querySelector('[data-in=fcat]'); if (s && s.options && s.options.length) s.value = s.options[Math.min(c, s.options.length - 1)].value; w.querySelector('[data-act=add]').click(); }; add('Salário', '3200', 0); setTimeout(() => add('Mercado', '410', 1), 200); setTimeout(() => add('Transporte', '120', 1), 400); })()", 844, 390, 2),
    ("157-desconto", "?skipboot=1&unlock=1&nofirst=1&open=desconto", 1500, "(() => { const w = document.querySelector('.win[data-app=desconto]'); const set = (n, v) => { const i = w.querySelector('[data-in=' + n + ']'); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } }; set('dprice', '200'); set('dpct', '15'); })()", 844, 390, 2),
    ("158-senhas", "?skipboot=1&unlock=1&nofirst=1&open=senhas", 1500, "(() => { const w = document.querySelector('.win[data-app=senhas]'); const b = w.querySelector('[data-act=gen]'); if (b) b.click(); })()", 844, 390, 2),
    ("159-paleta", "?skipboot=1&unlock=1&nofirst=1&open=paleta", 1500, "", 844, 390, 2),
    ("160-relogio-mundial", "?skipboot=1&unlock=1&nofirst=1&open=relogio-mundial", 1600, "", 844, 390, 2),
    ("161-feriados", "?skipboot=1&unlock=1&nofirst=1&open=feriados", 1600, "", 844, 390, 2),
    ("162-livros", "?skipboot=1&unlock=1&nofirst=1&open=livros", 1600, "", 844, 390, 2),
    ("163-barras", "?skipboot=1&unlock=1&nofirst=1&open=barras", 1600, "", 844, 390, 2),
    ("164-editor", "?skipboot=1&unlock=1&nofirst=1&open=editor", 1600, "", 844, 390, 2),
    ("165-downloads", "?skipboot=1&unlock=1&nofirst=1&open=downloads", 1600, "", 844, 390, 2),
    ("166-lixeira", "?skipboot=1&unlock=1&nofirst=1&open=lixeira", 1600, "", 844, 390, 2),
    ("167-jogo-velha", "?skipboot=1&unlock=1&nofirst=1&open=velha", 1600, "", 844, 390, 2),
    ("168-jogo-2048", "?skipboot=1&unlock=1&nofirst=1&open=jogo2048", 1600, "", 844, 390, 2),
    ("169-sudoku", "?skipboot=1&unlock=1&nofirst=1&open=sudoku", 1600, "", 844, 390, 2),
    ("170-campo-minado", "?skipboot=1&unlock=1&nofirst=1&open=campo", 1600, "", 844, 390, 2),
    ("171-cobra", "?skipboot=1&unlock=1&nofirst=1&open=cobra", 1600, "", 844, 390, 2),
    ("172-loja-do-mamute", "?skipboot=1&unlock=1&nofirst=1&open=store", 1700, "(() => { const t = document.querySelector('.win[data-app=store] [data-tab=mamute]'); if (t) t.click(); })()", 844, 390, 2),
    ("173-loja-chatgpt", "?skipboot=1&unlock=1&nofirst=1&open=store", 1700, "(() => { const w = document.querySelector('.win[data-app=store]'); const i = w.querySelector('.st-search input'); i.value = 'chatgpt'; i.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => { const c = w.querySelector('.st-card'); if (c) c.click(); }, 350); })()", 844, 390, 2),
    ("174-compartilhar", "?skipboot=1&unlock=1&nofirst=1&open=notas", 1500, "(() => { UI.share({ kind: 'nota', title: 'Receita de bolo', text: '3 ovos, 2 copos de farinha e muito Mamute.' }); })()", 844, 390, 2),
    ("175-desktop-640-2.1", "?skipboot=1&unlock=1&nofirst=1", 1500, "", 640, 360, 2),
    ("176-launchpad-2.1-640", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1600, "", 640, 360, 2),
    ("177-navegador-640", "?skipboot=1&unlock=1&nofirst=1&open=navegador", 1600, "", 640, 360, 2),
    ("178-morse", "?skipboot=1&unlock=1&nofirst=1&open=morse", 1500, "(() => { const t=document.querySelector('.win[data-app=morse] [data-in=mtexto]'); t.value='MAMUTE SOS'; t.dispatchEvent(new Event('input',{bubbles:true})); })()", 1600, 390, 2),
    ("179-termo", "?skipboot=1&unlock=1&nofirst=1&open=termo", 1600, "(() => { const w=document.querySelector('.win[data-app=termo]'); ['M','A','M','U','T','E','NTER'].forEach(k=>{}); ['M','A','M','U','T','ENTER'].forEach(k=>{ const b=w.querySelector('[data-k='+k+']'); if(b) b.click(); }); })()", 844, 390, 2),
    ("180-genius", "?skipboot=1&unlock=1&nofirst=1&open=genius", 1600, "(() => { document.querySelector('.win[data-app=genius] [data-act=gn-go]').click(); })()", 1900, 390, 2),
    ("181-memoria", "?skipboot=1&unlock=1&nofirst=1&open=memoria", 1600, '(() => { const w=document.querySelector(\'.win[data-app=memoria]\'); w.querySelector(\'[data-i="0"]\').click(); w.querySelector(\'[data-i="5"]\').click(); })()', 844, 390, 2),
    ("182-forca", "?skipboot=1&unlock=1&nofirst=1&open=forca", 1600, "(() => { const w=document.querySelector('.win[data-app=forca]'); const word=w.querySelector('[data-app=forca]').dataset.word; const c=word[0]; const b=Array.from(w.querySelectorAll('.fq-k')).find(x=>x.dataset.l===c); if(b) b.click(); })()", 844, 390, 2),
    ("183-pong", "?skipboot=1&unlock=1&nofirst=1&open=pong", 1600, "(() => { document.querySelector('.win[data-app=pong] [data-act=pg-go]').click(); })()", 2000, 390, 2),
    ("184-ceu", "?skipboot=1&unlock=1&nofirst=1&open=ceu", 1600, '', 844, 390, 2),
    ("185-piano", "?skipboot=1&unlock=1&nofirst=1&open=piano", 1600, '(() => { [\'60\',\'64\',\'67\'].forEach(m=>{ const k=document.querySelector(\'.win[data-app=piano] [data-midi="\'+m+\'"]\'); if(k) k.dispatchEvent(new PointerEvent(\'pointerdown\',{bubbles:true})); }); })()', 844, 390, 2),
    ("186-agua", "?skipboot=1&unlock=1&nofirst=1&open=agua", 1600, "(() => { const w=document.querySelector('.win[data-app=agua]'); for(let i=0;i<3;i++){ w.querySelector('[data-act=ag-plus]').click(); } })()", 844, 390, 2),
    ("187-cifra", "?skipboot=1&unlock=1&nofirst=1&open=cifra", 1600, "(() => { const w=document.querySelector('.win[data-app=cifra]'); const s=w.querySelector('[data-in=cfshift]'); s.value='3'; s.dispatchEvent(new Event('input',{bubbles:true})); const t=w.querySelector('[data-in=cfin]'); t.value='MAMUTE OS'; t.dispatchEvent(new Event('input',{bubbles:true})); w.querySelector('[data-act=enc]').click(); })()", 844, 390, 2),
    ("188-bases", "?skipboot=1&unlock=1&nofirst=1&open=bases", 1600, "(() => { const w=document.querySelector('.win[data-app=bases]'); const v=w.querySelector('[data-in=bsval]'); v.value='1010'; v.dispatchEvent(new Event('input',{bubbles:true})); })()", 844, 390, 2),
    ("189-matematica", "?skipboot=1&unlock=1&nofirst=1&open=matematica", 1600, '', 844, 390, 2),
    ("190-xadrez", "?skipboot=1&unlock=1&nofirst=1&open=xclock", 1600, "(() => { document.querySelector('.win[data-app=xclock] [data-act=xc-go]').click(); })()", 2200, 390, 2),
    ("191-lanterna", "?skipboot=1&unlock=1&nofirst=1&open=lanterna", 1600, "(() => { document.querySelector('.win[data-app=lanterna] .ln-btn').click(); })()", 844, 390, 2),
    ("192-respiro", "?skipboot=1&unlock=1&nofirst=1&open=respiro", 1600, "(() => { document.querySelector('.win[data-app=respiro] [data-act=rp-go]').click(); })()", 1800, 390, 2),
    ("193-flashcards", "?skipboot=1&unlock=1&nofirst=1&open=flash", 1600, "(() => { const b=document.querySelector('.win[data-app=flash]'); const f=b.querySelector('[data-in=fcf]'), v=b.querySelector('[data-in=fcv]'); f.value='Capital do Brasil?'; f.dispatchEvent(new Event('input',{bubbles:true})); v.value='Brasília'; v.dispatchEvent(new Event('input',{bubbles:true})); b.querySelector('[data-act=fc-add]').click(); b.querySelector('[data-act=fc-study]').click(); b.querySelector('[data-act=fc-show]').click(); })()", 844, 390, 2),
    ("194-arquivos-busca", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1600, "(() => { const d=FS.home()+'/Documentos/Teste22'; FS.mkdir(FS.home()+'/Documentos'); FS.mkdir(d); FS.write(d+'/relatorio.txt','abc'); FS.write(d+'/foto.png','x'); FS.write(d+'/musica.mp3','y'); const w=WM.byApp('finder')[0]; WM.open('finder',{path:d}); setTimeout(()=>{ const ws=WM.byApp('finder'); const ww=ws[ws.length-1]; const i=ww.el.querySelector('.fd-search-in'); i.value='foto'; i.dispatchEvent(new Event('input',{bubbles:true})); }, 500); })()", 2000, 390, 2),
    ("195-navegador-leitura", "?skipboot=1&unlock=1&nofirst=1&open=navegador", 1500, "(() => { WM.open('navegador',{url:'http://127.0.0.1:8765/_reader_demo.html'}); setTimeout(()=>{ const ws=WM.byApp('navegador'); const w=ws[ws.length-1]; w.el.querySelector('.nv-bar [data-act=read]').click(); }, 1400); })()", 844, 390, 2),
    ("196-loja-2.2", "?skipboot=1&unlock=1&nofirst=1&open=store", 1800, '', 844, 390, 2),
    ("197-launchpad-2.2-640", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1700, "(() => { WM.close && 0; document.querySelectorAll('.win').forEach(w=>{}); const lp=document.getElementById('launchpad'); if(window.Launchpad && Launchpad.open) Launchpad.open(); else { const b=document.getElementById('lp-btn') || document.querySelector('[data-act=launchpad]'); if(b) b.click(); } })()", 640, 360, 2),
    ("198-terminal-2.2", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=morse SOS;cowsay Muuu;rev mamute;expr 6 * 7;sha256 mamute", 2000, "", 844, 390, 2),
    ("199-navegador-leitura-640", "?skipboot=1&unlock=1&nofirst=1&open=navegador", 1500, "(() => { WM.open('navegador',{url:'http://127.0.0.1:8765/_reader_demo.html'}); setTimeout(()=>{ const ws=WM.byApp('navegador'); const w=ws[ws.length-1]; w.el.querySelector('.nv-bar [data-act=read]').click(); }, 1400); })()", 640, 360, 2),
    ("200-termo-640", "?skipboot=1&unlock=1&nofirst=1&open=termo", 1600, "(() => { const w=document.querySelector('.win[data-app=termo]'); ['M','A','M','U','T','ENTER'].forEach(k=>{ const b=w.querySelector('[data-k='+k+']'); if(b) b.click(); }); })()", 640, 360, 2),
    # ---- v2.2.0: Linux Mamute (Alpine real com PRoot; prévia simulada no navegador) e temas inspirados no Linux
    ("201-linux-mamute", "?skipboot=1&unlock=1&nofirst=1&open=linux", 3300, "", 844, 390, 2),
    ("202-linux-mamute-640", "?skipboot=1&unlock=1&nofirst=1&open=linux", 3300, "", 640, 360, 2),
    ("203-linux-mamute-comandos", "?skipboot=1&unlock=1&nofirst=1&open=linux", 3300, "(() => { const w=WM.byApp('linux')[0]; w.inst.run('ls /'); setTimeout(()=>w.inst.run('cat /etc/os-release | head -3'), 500); })()", 844, 390, 2),
    ("204-tema-mint", "?skipboot=1&unlock=1&nofirst=1&open=linux", 1500, "(() => { Store.setMany({skin:'mint', dark:false, accent:'blue', wallpaper:'mint'}); })()", 844, 390, 2),
    ("205-tema-zorin", "?skipboot=1&unlock=1&nofirst=1&open=terminal", 1500, "(() => { Store.setMany({skin:'zorin', dark:true, accent:'blue', wallpaper:'zorin'}); })()", 844, 390, 2),
    ("206-tema-cutefish", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1500, "(() => { Store.setMany({skin:'cutefish', dark:false, accent:'blue', wallpaper:'cutefish'}); })()", 844, 390, 2),
    ("207-ajustes-temas", "?skipboot=1&unlock=1&nofirst=1&open=settings", 1600, "(() => { const b=document.querySelector('.st-nav[data-pane=appearance]'); if (b) b.click(); const s=document.querySelector('.st-panes'); if (s) s.scrollTop = 40; })()", 844, 390, 2),
    ("208-setup-visual", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Setup.open({step:2}); })()", 844, 390, 2),
    ("209-setup-visual-mint", "?skipboot=1&unlock=1&nofirst=1", 1500, "(() => { Setup.open({step:2}); setTimeout(()=>{ const b=document.querySelector('#setup .su-theme[data-theme=mint]'); if (b) b.click(); }, 500); })()", 844, 390, 2),
    ("210-tema-mint-640", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1500, "(() => { Store.setMany({skin:'mint', dark:false, accent:'blue', wallpaper:'mint'}); })()", 640, 360, 2),
]

# name -> extra wait after feeding the sample WebM to the Cinema app
CINEMA_FILES = {
    "35-cinema-playing": 1400,
    "36-cinema-idle": 4600,
    "38-cinema-640": 1400,
}

# name -> short wait after js so the genie animation is captured mid-flight
POST_JS_WAIT = {
    "143-terminal-abas": 1000,
    "147-modo-foco": 700,
    "148-modo-crianca": 700,
    "149-protetor": 700,
    "150-widgets-novos": 1100,
    "152-adesivos": 1100,
    "153-compras": 1000,
    "154-habitos": 1100,
    "156-financas": 1000,
    "158-senhas": 800,
    "172-loja-do-mamute": 900,
    "173-loja-chatgpt": 1100,
    "174-compartilhar": 800,
    "65-genie-minimizando": 780,
    "75-missao": 1300,
    "82-central-notificacoes": 700,
    "84-desktop-multitarefa": 900,
    "85-tema-personalizado": 600,
    "86-escala-130": 800,
    "51-freefall-dry-run": 1500,
    "52-freefall-guide": 1500,
    "92-security-firewall": 1600,
    "93-security-scanner": 3600,
    "98-freefall-offline": 2600,
    "99-monitor-tarefas": 1800,
    "100-notificacoes-android": 1200,
    "101-retrato": 1000,
    "102-security-firewall-640": 1600,
    "105-security-scanner-640": 3600,
    "114-qr": 800,
    "125-dados": 700,
    "122-tarefas": 900,
    "121-rascunho": 1000,
    "123-contatos": 1300,
    "130-loja-detalhe": 1100,
    "131-calc-cientifica": 1000,
    "136-qr-640": 800,
    "137-dados-640": 700,
    "203-linux-mamute-comandos": 1400,
    "208-setup-visual": 800,
    "209-setup-visual-mint": 1200,
    "195-navegador-leitura": 2000,
    "199-navegador-leitura-640": 2000,
}


def run(selected=None, width=None, height=None, dsf=None):
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])
        for (name, query, wait_ms, js, w, h, d) in SCENARIOS:
            if selected and name not in selected and not any(name.startswith(s) for s in selected):
                continue
            ctx = browser.new_context(viewport={"width": width or w, "height": height or h}, device_scale_factor=dsf or d, is_mobile=True, has_touch=True, locale="pt-BR")
            page = ctx.new_page()
            logs = []
            page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
            page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
            page.goto(BASE + query, wait_until="load")
            page.wait_for_timeout(wait_ms)
            if name in CINEMA_FILES:
                try:
                    page.set_input_files(".xcine-file", VIDEO)
                    page.wait_for_timeout(CINEMA_FILES[name])
                except Exception as e:
                    logs.append(f"[harness-js] {e}")
            if js:
                try:
                    page.evaluate(js)
                    page.wait_for_timeout(POST_JS_WAIT.get(name, 500))
                except Exception as e:
                    logs.append(f"[harness-js] {e}")
            path = os.path.join(OUT, name + ".png")
            page.screenshot(path=path)
            errs = [l for l in logs if l.startswith("[pageerror]") or l.startswith("[error]") or l.startswith("[harness-js]")]
            results.append({"name": name, "path": path, "errors": errs, "logs": logs[:30]})
            ctx.close()
        browser.close()
    for r in results:
        print(f"== {r['name']}: {r['path']}")
        for l in r["logs"]:
            print("   ", l)
    return results


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    w = h = d = None
    for a in sys.argv[1:]:
        if a.startswith("--w="): w = int(a[4:])
        if a.startswith("--h="): h = int(a[4:])
        if a.startswith("--d="): d = float(a[4:])
    run(args or None, w, h, d)
