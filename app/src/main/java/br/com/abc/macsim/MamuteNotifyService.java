package br.com.abc.macsim;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Mamute OS — notificações do Android (1.4.0, opcional).
 *
 * Serviço de escuta de notificações do próprio sistema (NotificationListenerService).
 * Só é ligado quando o usuário autoriza em Ajustes → Privacidade → "Mostrar
 * notificações dos apps no Mamute" (o Android abre a tela de Acesso às notificações).
 * Tudo acontece no aparelho: as notificações são repassadas para a Central de
 * Notificações do Mamute e nada é enviado para a internet. Ficam guardadas as
 * últimas 60, só na memória do processo.
 */
public class MamuteNotifyService extends NotificationListenerService {

    public static final List<JSONObject> LOG = new ArrayList<JSONObject>();

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null) return;
            String pkg = sbn.getPackageName();
            if (pkg == null) return;
            if (pkg.equals("br.com.abc.macsim") || pkg.equals("android")) return;
            Notification n = sbn.getNotification();
            if (n == null) return;
            // ignora notificações fixas (música tocando, downloads em andamento etc.)
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            Bundle ex = n.extras;
            CharSequence title = ex != null ? ex.getCharSequence(Notification.EXTRA_TITLE) : null;
            CharSequence text = ex != null ? ex.getCharSequence(Notification.EXTRA_TEXT) : null;
            CharSequence big = ex != null ? ex.getCharSequence(Notification.EXTRA_BIG_TEXT) : null;
            if (text == null && big != null) text = big;
            if ((title == null || title.length() == 0) && (text == null || text.length() == 0)) return;
            String app = pkg;
            try {
                android.content.pm.ApplicationInfo ai = getPackageManager().getApplicationInfo(pkg, 0);
                app = String.valueOf(getPackageManager().getApplicationLabel(ai));
            } catch (Exception e) { /* app sem rótulo legível */ }
            JSONObject o = new JSONObject();
            o.put("pkg", pkg);
            o.put("app", app);
            o.put("title", title == null ? "" : title.toString());
            o.put("text", text == null ? "" : text.toString());
            o.put("at", System.currentTimeMillis());
            synchronized (LOG) {
                if (!LOG.isEmpty()) {
                    JSONObject last = LOG.get(0);
                    if (pkg.equals(last.optString("pkg")) && o.optString("title").equals(last.optString("title")) && o.optString("text").equals(last.optString("text"))) return;
                }
                LOG.add(0, o);
                while (LOG.size() > 60) LOG.remove(LOG.size() - 1);
            }
            Bridge.onAndroidNotification(o);
        } catch (Exception e) { /* notificação em formato inesperado: ignora */ }
    }

    public static String listJson() {
        JSONArray a = new JSONArray();
        synchronized (LOG) { for (JSONObject o : LOG) a.put(o); }
        return a.toString();
    }

    public static void clear() {
        synchronized (LOG) { LOG.clear(); }
    }

    /** O usuário ligou o Mamute OS em "Acesso às notificações"? */
    public static boolean enabled(android.content.Context c) {
        try {
            String flat = android.provider.Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
            if (flat == null) return false;
            String me = c.getPackageName();
            String[] parts = flat.split(":");
            for (String p : parts) { if (p != null && p.startsWith(me)) return true; }
        } catch (Exception e) { }
        return false;
    }
}
