package br.com.abc.macsim;

import android.content.Context;
import android.os.Environment;
import android.os.StatFs;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;

/**
 * "Mamute OS" storage. Every path the web UI sees ("/Users/usuario/...") is
 * mapped inside the app's own files folder "Mamute OS", kept in the
 * app-specific external files directory when available (Android removes it
 * together with the app on uninstall) and in the private files directory
 * otherwise. Nothing is ever written outside of it and no path can escape it
 * (".." is rejected).
 */
public final class Fs {
    private static final long MAX_READ = 2L * 1024 * 1024; // 2 MB
    /** Limite para leitura/escrita binária (base64) usada pelo Visualizador (ZIP, imagens, PDF…). */
    public static final long MAX_B64 = 24L * 1024 * 1024; // 24 MB
    private static boolean migrated = false;

    private Fs() {}

    public static File root(Context ctx) {
        File base = null;
        try { base = ctx.getExternalFilesDir(null); } catch (Exception ignored) {}
        if (base == null) base = ctx.getFilesDir();
        File r = new File(base, "Mamute OS");
        migrate(ctx, r);
        if (!r.exists()) r.mkdirs();
        return r;
    }

    /** Moves data from the old "macdisk" folder (1.0–1.2) into "Mamute OS" once. */
    private static synchronized void migrate(Context ctx, File newRoot) {
        if (migrated) return;
        migrated = true;
        try {
            File old = new File(ctx.getFilesDir(), "macdisk");
            if (!old.exists() || old.equals(newRoot)) return;
            if (!newRoot.exists()) {
                if (old.renameTo(newRoot)) return;
                if (copyRec(old, newRoot) && deleteRec(old)) return;
            }
            File[] kids = old.listFiles();
            if (kids != null) {
                for (File k : kids) {
                    File dst = new File(newRoot, k.getName());
                    if (!dst.exists()) {
                        if (!k.renameTo(dst)) {
                            try { copyRec(k, dst); deleteRec(k); } catch (Exception ignored) {}
                        }
                    }
                }
            }
            // Remove the old folder if everything was moved.
            File[] left = old.listFiles();
            if (left == null || left.length == 0) deleteRec(old);
        } catch (Exception ignored) {}
    }

    /** Resolve a virtual absolute path to a real file inside the sandbox, or null if invalid. */
    public static File resolve(Context ctx, String vpath) {
        if (vpath == null) vpath = "/";
        String norm = vpath.replace('\\', '/').trim();
        if (norm.isEmpty()) norm = "/";
        if (!norm.startsWith("/")) norm = "/" + norm;
        File root = root(ctx);
        File cur = root;
        for (String p : norm.split("/")) {
            if (p.isEmpty() || p.equals(".")) continue;
            if (p.equals("..") || p.indexOf('\0') >= 0) return null;
            cur = new File(cur, p);
        }
        try {
            String rootCan = root.getCanonicalPath();
            String can = cur.getCanonicalPath();
            if (!can.equals(rootCan) && !can.startsWith(rootCan + File.separator)) return null;
        } catch (IOException e) {
            return null;
        }
        return cur;
    }

    private static JSONObject ok() {
        JSONObject o = new JSONObject();
        try { o.put("ok", true); } catch (Exception ignored) {}
        return o;
    }

    private static JSONObject err(String msg) {
        JSONObject o = new JSONObject();
        try { o.put("ok", false); o.put("error", msg); } catch (Exception ignored) {}
        return o;
    }

    private static String normPath(File root, File f) {
        String r = root.getAbsolutePath();
        String a = f.getAbsolutePath();
        if (a.equals(r)) return "/";
        if (a.startsWith(r)) return a.substring(r.length()).replace(File.separatorChar, '/');
        return a;
    }

    public static String list(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        if (!f.exists()) return err("Não existe: " + vpath).toString();
        if (!f.isDirectory()) return err("Não é uma pasta").toString();
        JSONArray arr = new JSONArray();
        File[] kids = f.listFiles();
        if (kids != null) {
            for (File k : kids) {
                try {
                    JSONObject e = new JSONObject();
                    e.put("name", k.getName());
                    e.put("dir", k.isDirectory());
                    e.put("size", k.isDirectory() ? 0 : k.length());
                    e.put("mtime", k.lastModified());
                    e.put("hidden", k.getName().startsWith("."));
                    arr.put(e);
                } catch (Exception ignored) {}
            }
        }
        JSONObject o = ok();
        try {
            o.put("entries", arr);
            o.put("path", normPath(root(ctx), f));
        } catch (Exception ignored) {}
        return o.toString();
    }

    public static String stat(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        JSONObject o = ok();
        try {
            o.put("exists", f.exists());
            if (f.exists()) {
                o.put("dir", f.isDirectory());
                o.put("size", f.isDirectory() ? dirSize(f) : f.length());
                o.put("mtime", f.lastModified());
                o.put("name", f.getName());
                o.put("path", normPath(root(ctx), f));
            }
        } catch (Exception ignored) {}
        return o.toString();
    }

    public static String read(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        if (!f.exists()) return err("Arquivo não encontrado: " + vpath).toString();
        if (f.isDirectory()) return err("É uma pasta: " + vpath).toString();
        if (f.length() > MAX_READ) return err("Arquivo muito grande para abrir").toString();
        try {
            byte[] data = readAll(f);
            for (byte b : data) {
                if (b == 0) return err("Arquivo binário").toString();
            }
            JSONObject o = ok();
            o.put("data", new String(data, StandardCharsets.UTF_8));
            o.put("size", data.length);
            return o.toString();
        } catch (Exception e) {
            return err("Falha ao ler: " + e.getMessage()).toString();
        }
    }

    public static String write(Context ctx, String vpath, String content) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        try {
            File parent = f.getParentFile();
            if (parent != null && !parent.exists() && !parent.mkdirs()) return err("Não foi possível criar a pasta").toString();
            try (Writer w = new OutputStreamWriter(new FileOutputStream(f, false), StandardCharsets.UTF_8)) {
                w.write(content == null ? "" : content);
            }
            return ok().toString();
        } catch (Exception e) {
            return err("Falha ao salvar: " + e.getMessage()).toString();
        }
    }

    /** Lê o arquivo como bytes e devolve em base64 (para o Visualizador Mamute). */
    public static String readB64(Context ctx, String vpath, int maxBytes) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        if (!f.exists()) return err("Arquivo não encontrado: " + vpath).toString();
        if (f.isDirectory()) return err("É uma pasta: " + vpath).toString();
        long limit = maxBytes > 0 ? Math.min((long) maxBytes, MAX_B64) : MAX_B64;
        try {
            long len = f.length();
            int want = (int) Math.min(len, limit);
            byte[] data = new byte[want];
            int off = 0;
            try (InputStream in = new FileInputStream(f)) {
                while (off < want) {
                    int n = in.read(data, off, want - off);
                    if (n <= 0) break;
                    off += n;
                }
            }
            if (off < data.length) data = java.util.Arrays.copyOf(data, off);
            JSONObject o = ok();
            o.put("data", Base64.encodeToString(data, Base64.NO_WRAP));
            o.put("size", len);
            o.put("read", off);
            o.put("truncated", len > off);
            return o.toString();
        } catch (Exception e) {
            return err("Falha ao ler: " + e.getMessage()).toString();
        }
    }

    /** Grava bytes (recebidos em base64) — usado ao extrair ZIP/TAR e ao salvar imagens. */
    public static String writeB64(Context ctx, String vpath, String b64) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        try {
            byte[] data = Base64.decode(b64 == null ? "" : b64, Base64.DEFAULT);
            if (data.length > MAX_B64) return err("Arquivo grande demais para gravar (limite de 24 MB)").toString();
            File parent = f.getParentFile();
            if (parent != null && !parent.exists() && !parent.mkdirs()) return err("Não foi possível criar a pasta").toString();
            try (FileOutputStream out = new FileOutputStream(f, false)) {
                out.write(data);
            }
            JSONObject o = ok();
            o.put("size", data.length);
            return o.toString();
        } catch (Exception e) {
            return err("Falha ao salvar: " + e.getMessage()).toString();
        }
    }

    public static String mkdir(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        if (f.exists()) return f.isDirectory() ? ok().toString() : err("Já existe um arquivo com esse nome").toString();
        if (f.mkdirs()) return ok().toString();
        return err("Não foi possível criar a pasta").toString();
    }

    public static String delete(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        if (!f.exists()) return err("Não existe: " + vpath).toString();
        if (f.equals(root(ctx))) return err("Não é possível apagar o disco").toString();
        if (deleteRec(f)) return ok().toString();
        return err("Não foi possível apagar").toString();
    }

    public static String move(Context ctx, String from, String to) {
        File a = resolve(ctx, from), b = resolve(ctx, to);
        if (a == null || b == null) return err("Caminho inválido").toString();
        if (!a.exists()) return err("Não existe: " + from).toString();
        try {
            if (b.exists()) {
                if (b.isDirectory()) b = new File(b, a.getName());
                else if (!b.delete()) return err("Destino já existe").toString();
            }
            File parent = b.getParentFile();
            if (parent != null && !parent.exists()) parent.mkdirs();
            if (a.renameTo(b)) return ok().toString();
            if (copyRec(a, b) && deleteRec(a)) return ok().toString();
            return err("Não foi possível mover").toString();
        } catch (Exception e) {
            return err("Falha ao mover: " + e.getMessage()).toString();
        }
    }

    public static String copy(Context ctx, String from, String to) {
        File a = resolve(ctx, from), b = resolve(ctx, to);
        if (a == null || b == null) return err("Caminho inválido").toString();
        if (!a.exists()) return err("Não existe: " + from).toString();
        try {
            if (b.exists() && b.isDirectory()) b = new File(b, a.getName());
            if (copyRec(a, b)) return ok().toString();
            return err("Não foi possível copiar").toString();
        } catch (Exception e) {
            return err("Falha ao copiar: " + e.getMessage()).toString();
        }
    }

    public static String usage(Context ctx, String vpath) {
        File f = resolve(ctx, vpath);
        if (f == null) return err("Caminho inválido").toString();
        JSONObject o = ok();
        try {
            o.put("size", f.isDirectory() ? dirSize(f) : f.length());
        } catch (Exception ignored) {}
        return o.toString();
    }

    /** Real storage information of the device (used by "Sobre Este Mac" / Ajustes). */
    public static JSONObject storage(Context ctx) {
        JSONObject o = new JSONObject();
        try {
            File data = Environment.getDataDirectory();
            StatFs sf = new StatFs(data.getPath());
            long total = sf.getBlockCountLong() * sf.getBlockSizeLong();
            long free = sf.getAvailableBlocksLong() * sf.getBlockSizeLong();
            o.put("deviceTotal", total);
            o.put("deviceFree", free);
            o.put("appData", dirSize(new File(ctx.getFilesDir().getParentFile(), "files")) + dirSize(ctx.getCacheDir()));
            o.put("sandbox", dirSize(root(ctx)));
            o.put("mamutePath", root(ctx).getAbsolutePath());
            o.put("mamuteSize", dirSize(root(ctx)));
            o.put("external", ctx.getExternalFilesDir(null) != null);
        } catch (Exception ignored) {}
        return o;
    }

    private static long dirSize(File f) {
        if (f == null || !f.exists()) return 0;
        if (f.isFile()) return f.length();
        long s = 0;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) s += dirSize(k);
        return s;
    }

    private static boolean deleteRec(File f) {
        if (f.isDirectory()) {
            File[] kids = f.listFiles();
            if (kids != null) for (File k : kids) deleteRec(k);
        }
        return f.delete();
    }

    private static boolean copyRec(File a, File b) throws IOException {
        if (a.isDirectory()) {
            if (!b.exists() && !b.mkdirs()) return false;
            File[] kids = a.listFiles();
            if (kids != null) for (File k : kids) if (!copyRec(k, new File(b, k.getName()))) return false;
            return true;
        }
        File parent = b.getParentFile();
        if (parent != null && !parent.exists()) parent.mkdirs();
        try (InputStream in = new FileInputStream(a); FileOutputStream out = new FileOutputStream(b)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        }
        return true;
    }

    private static byte[] readAll(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) {
                bos.write(buf, 0, n);
                if (bos.size() > MAX_READ) break;
            }
            return bos.toByteArray();
        }
    }
}
