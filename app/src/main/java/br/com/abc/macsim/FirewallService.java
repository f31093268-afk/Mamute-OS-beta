package br.com.abc.macsim;

import android.content.Intent;
import android.net.VpnService;
import android.os.ParcelFileDescriptor;

import java.io.FileInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Security Mamute — firewall de verdade, sem root, dentro do que o Android permite.
 *
 * Como funciona: o Android só deixa um app mandar tráfego para a rede se ele estiver
 * coberto por uma VPN. Este serviço usa VpnService (API pública do Android, com o
 * consentimento explícito do usuário na caixa "Solicitação de conexão") e cria um túnel
 * que cobre APENAS os aplicativos escolhidos para bloquear (addAllowedApplication).
 * O túnel não tem servidor depois dele: os pacotes são lidos e descartados, então os
 * apps bloqueados ficam sem internet (Wi-Fi, dados móveis, DNS) e os demais continuam
 * normais, fora da VPN. É bloqueio por aplicativo de verdade, reversível a qualquer
 * momento (Desligar firewall ou revogar a VPN nas configurações do Android).
 *
 * Limites honestos: não inspeciona domínios/URLs nem filtra por conteúdo (não é um
 * proxy), não pega tráfego que o app já tinha em cache, e não funciona em aparelhos
 * onde outra VPN já está ativa (o Android só permite uma por vez).
 */
public class FirewallService extends VpnService implements Runnable {
    public static final String ACTION_START = "br.com.abc.macsim.FIREWALL_START";
    public static final String ACTION_STOP = "br.com.abc.macsim.FIREWALL_STOP";
    public static final String EXTRA_PACKAGES = "packages";

    public static volatile boolean running = false;
    public static final Set<String> blocked = Collections.newSetFromMap(new ConcurrentHashMap<String, Boolean>());

    private ParcelFileDescriptor tun;
    private Thread thread;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopFirewall();
            return START_NOT_STICKY;
        }
        String csv = intent != null ? intent.getStringExtra(EXTRA_PACKAGES) : null;
        blocked.clear();
        if (csv != null) {
            for (String p : csv.split(",")) {
                if (p != null && p.trim().length() > 0) blocked.add(p.trim());
            }
        }
        startFirewall();
        return START_STICKY;
    }

    private void startFirewall() {
        stopTun();
        running = false;
        if (blocked.isEmpty()) return;
        try {
            Builder b = new Builder();
            b.setSession("Security Mamute");
            b.addAddress("10.111.222.1", 24);
            b.addRoute("0.0.0.0", 0);
            int n = 0;
            for (String p : blocked) {
                try {
                    b.addAllowedApplication(p);
                    n++;
                } catch (Exception e) {
                    // pacote não instalado (ou removido): ignora
                }
            }
            if (n == 0) return;
            b.setBlocking(true);
            tun = b.establish();
            if (tun == null) return;
            running = true;
            thread = new Thread(this, "mamute-firewall");
            thread.start();
        } catch (Exception e) {
            running = false;
        }
    }

    private void stopTun() {
        ParcelFileDescriptor fd = tun;
        tun = null;
        if (fd != null) {
            try { fd.close(); } catch (IOException e) { /* já fechado */ }
        }
        Thread t = thread;
        thread = null;
        if (t != null) t.interrupt();
    }

    public void stopFirewall() {
        running = false;
        stopTun();
        stopSelf();
    }

    /** Lê e descarta os pacotes dos apps bloqueados: não há upstream, nada sai do aparelho. */
    @Override
    public void run() {
        ParcelFileDescriptor fd = tun;
        if (fd == null) return;
        byte[] buf = new byte[32767];
        try (FileInputStream in = new FileInputStream(fd.getFileDescriptor())) {
            while (running && tun == fd) {
                int len = in.read(buf);
                if (len < 0) break;
                // descartado de propósito
            }
        } catch (IOException e) {
            // túnel fechado
        }
    }

    @Override
    public void onRevoke() {
        stopFirewall();
        super.onRevoke();
    }

    @Override
    public void onDestroy() {
        stopTun();
        running = false;
        super.onDestroy();
    }
}
