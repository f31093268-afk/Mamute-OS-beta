package br.com.abc.macsim;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.os.Build;
import android.system.Os;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPInputStream;

/**
 * Linux de verdade dentro do app, sem root (v2.2.0).
 *
 * O Alpine Linux minirootfs (userland musl + busybox + apk) é extraído dos assets para
 * o armazenamento interno do app ("Mamute OS/Linux") e executado com o PRoot do Termux
 * (binários oficiais, GPLv2) que vai embutido em jniLibs como lib*.so — o único lugar
 * de onde o Android 10+ deixa um app executar código (nativeLibraryDir). O loader do
 * PRoot (libproot-loader.so) mapeia os binários do rootfs em memória, então nada do
 * rootfs precisa de execve. O kernel e o SELinux continuam os do Android: é um Linux
 * de usuário (userland) real, não uma máquina virtual.
 *
 * Tudo fica no aparelho; nada é enviado para lugar nenhum.
 */
public final class Linux {
    /** Versão do minirootfs embutido (Alpine v3.25.1). */
    private static final String ROOTFS = "3.25.1";
    private static final String MARK = ".mamute-linux";
    private static final int MAX_OUT = 200 * 1024;
    private static final int TIMEOUT_MS = 25000;

    private Linux() {}

    // ------------------------------------------------------------ ambiente

    /** ABI escolhida entre as que o aparelho suporta e que têm Linux embutido. */
    public static String abi() {
        String[] abis;
        try { abis = Build.SUPPORTED_ABIS; } catch (Throwable t) { return null; }
        if (abis == null) return null;
        for (String a : abis) {
            if ("arm64-v8a".equals(a) || "armeabi-v7a".equals(a) || "x86_64".equals(a)) return a;
        }
        return null;
    }

    public static String archOf(String abi) {
        if ("arm64-v8a".equals(abi)) return "aarch64";
        if ("armeabi-v7a".equals(abi)) return "armv7";
        if ("x86_64".equals(abi)) return "x86_64";
        return "";
    }

    /** Pasta interna do Linux (o rootfs precisa ficar aqui: o loader do proot o mapeia em memória). */
    static File base(Context ctx, String abi) {
        return new File(new File(ctx.getFilesDir(), "Mamute OS"), "Linux/" + abi);
    }

    static File rootfsDir(Context ctx, String abi) { return new File(base(ctx, abi), "rootfs"); }

    static File tmpDir(Context ctx, String abi) {
        File f = new File(base(ctx, abi), "tmp");
        if (!f.exists()) f.mkdirs();
        return f;
    }

    /** Pasta visível no Arquivos ("Mamute OS/Linux"), montada dentro do Linux em /home/mamute. */
    static File shareDir(Context ctx) {
        File f = new File(Fs.root(ctx), "Linux");
        if (!f.exists()) f.mkdirs();
        return f;
    }

    static boolean installed(Context ctx, String abi) {
        if (abi == null) return false;
        File m = new File(rootfsDir(ctx, abi), MARK);
        if (!m.isFile()) return false;
        try {
            return (abi + "|" + ROOTFS).equals(readText(m, 64).trim());
        } catch (Exception e) { return false; }
    }

    // ------------------------------------------------------------ ping

    public static String ping(Context ctx) {
        JSONObject o = new JSONObject();
        try {
            String abi = abi();
            o.put("ok", true);
            o.put("android", true);
            o.put("supported", abi != null);
            o.put("abi", abi == null ? "" : abi);
            o.put("arch", archOf(abi));
            o.put("os", "Alpine Linux " + ROOTFS);
            o.put("kernel", System.getProperty("os.version", ""));
            o.put("shell", "/bin/sh");
            o.put("installed", installed(ctx, abi));
            String nativeDir = ctx.getApplicationInfo().nativeLibraryDir;
            o.put("proot", nativeDir != null && new File(nativeDir, "libproot.so").isFile());
            long size = 0;
            if (abi != null && installed(ctx, abi)) size = dirSize(rootfsDir(ctx, abi));
            o.put("size", size);
            long free = 0;
            try { free = ctx.getFilesDir().getUsableSpace(); } catch (Throwable t) {}
            o.put("free", free);
            o.put("root", abi == null ? "" : rootfsDir(ctx, abi).getAbsolutePath());
        } catch (Exception e) {
            try { o.put("ok", false); o.put("error", String.valueOf(e.getMessage())); } catch (Exception ignored) {}
        }
        return o.toString();
    }

    // ------------------------------------------------------------ preparar (extrair rootfs)

    /** Extrai o minirootfs e prepara as pastas. Pode levar alguns segundos na primeira vez. */
    public static synchronized String setup(Context ctx) {
        JSONObject o = new JSONObject();
        long t0 = System.currentTimeMillis();
        try {
            String abi = abi();
            if (abi == null) {
                o.put("ok", false);
                o.put("error", "Este processador não é arm64, armv7 nem x86_64 — o Linux embutido não roda aqui.");
                return o.toString();
            }
            String arch = archOf(abi);
            File root = rootfsDir(ctx, abi);
            File base = base(ctx, abi);
            if (!base.exists()) base.mkdirs();
            deleteTree(root);
            root.mkdirs();
            String asset = "rootfs-" + arch + ".tar.gz";
            int[] count = new int[2]; // [0] = arquivos, [1] = bytes
            extract(ctx, asset, root, count);
            // pastas que o Linux espera encontrar (algumas são montadas do Android no run)
            String[] dirs = { "dev", "proc", "sys", "tmp", "root", "home", "home/mamute", "mnt", "media", "run", "var/tmp" };
            for (String d : dirs) new File(root, d).mkdirs();
            chmod(new File(root, "tmp"), 01777);
            chmod(new File(root, "var/tmp"), 01777);
            chmod(new File(root, "root"), 0700);
            writeResolv(ctx, new File(root, "etc/resolv.conf"));
            writeText(new File(root, MARK), abi + "|" + ROOTFS);
            long ms = System.currentTimeMillis() - t0;
            o.put("ok", true);
            o.put("installed", true);
            o.put("abi", abi);
            o.put("arch", arch);
            o.put("os", "Alpine Linux " + ROOTFS);
            o.put("ms", ms);
            o.put("files", count[0]);
            o.put("bytes", count[1]);
            o.put("size", dirSize(root));
            o.put("free", ctx.getFilesDir().getUsableSpace());
        } catch (Throwable e) {
            try {
                o.put("ok", false);
                o.put("error", "Não foi possível preparar o Linux: " + e);
            } catch (Exception ignored) {}
        }
        return o.toString();
    }

    // ------------------------------------------------------------ rodar comando

    /** Roda um comando no Alpine via PRoot. Devolve {ok, out, code, cwd, ms, error}. */
    public static String run(Context ctx, String cmd, String cwd) {
        JSONObject o = new JSONObject();
        long t0 = System.currentTimeMillis();
        try {
            String abi = abi();
            if (abi == null) return fail(o, "Este processador não é arm64, armv7 nem x86_64 — o Linux embutido não roda aqui.");
            if (!installed(ctx, abi)) return fail(o, "O Linux ainda não foi preparado. Abra o app Linux Mamute para preparar.");
            String nativeDir = ctx.getApplicationInfo().nativeLibraryDir;
            File proot = nativeDir == null ? null : new File(nativeDir, "libproot.so");
            File loader = nativeDir == null ? null : new File(nativeDir, "libproot-loader.so");
            if (proot == null || !proot.isFile() || !loader.isFile()) {
                return fail(o, "Os binários do Linux não vieram nesta instalação do app.");
            }
            File root = rootfsDir(ctx, abi);
            File tmp = tmpDir(ctx, abi);
            File l2s = new File(tmp, "l2s");
            if (!l2s.exists()) l2s.mkdirs();
            String wd = (cwd == null || !cwd.startsWith("/")) ? "/root" : cwd;
            String script = (cmd == null ? "" : cmd) + "\n__rc=$?\nprintf '\\n__MAMUTE_PWD__%s' \"$PWD\"\nexit $__rc\n";

            List<String> a = new ArrayList<>();
            a.add(proot.getAbsolutePath());
            a.add("--link2symlink");
            a.add("-0");
            a.add("-r"); a.add(root.getAbsolutePath());
            a.add("-b"); a.add("/dev");
            a.add("-b"); a.add("/proc");
            a.add("-b"); a.add("/sys");
            a.add("-b"); a.add(shareDir(ctx).getAbsolutePath() + ":/home/mamute");
            a.add("-w"); a.add(wd);
            a.add("/usr/bin/env");
            a.add("-i");
            a.add("HOME=/root");
            a.add("PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin");
            a.add("TERM=xterm-256color");
            a.add("LANG=C.UTF-8");
            a.add("USER=root");
            a.add("LOGNAME=root");
            a.add("PWD=" + wd);
            a.add("/bin/sh");
            a.add("-c");
            a.add(script);

            ProcessBuilder pb = new ProcessBuilder(a);
            pb.directory(tmp);
            pb.redirectErrorStream(true);
            Map<String, String> env = pb.environment();
            env.put("LD_LIBRARY_PATH", nativeDir);
            env.put("PROOT_LOADER", loader.getAbsolutePath());
            env.put("PROOT_TMP_DIR", tmp.getAbsolutePath());
            env.put("PROOT_L2S_DIR", l2s.getAbsolutePath());
            env.put("HOME", "/root");
            env.put("PATH", "/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin");

            Process p = pb.start();
            final Process fp = p;
            Thread killer = new Thread(() -> {
                try { Thread.sleep(TIMEOUT_MS); fp.destroy(); } catch (InterruptedException ignored) {}
            });
            killer.setDaemon(true);
            killer.start();
            String out = readAll(p.getInputStream(), MAX_OUT);
            int code = p.waitFor();
            killer.interrupt();
            long ms = System.currentTimeMillis() - t0;
            boolean timedOut = ms >= TIMEOUT_MS - 50 && code != 0;
            String newCwd = wd;
            int idx = out.lastIndexOf("\n__MAMUTE_PWD__");
            if (idx >= 0) {
                String rest = out.substring(idx + "\n__MAMUTE_PWD__".length());
                int nl = rest.indexOf('\n');
                if (nl >= 0) rest = rest.substring(0, nl);
                if (rest.startsWith("/")) newCwd = rest.trim();
                out = out.substring(0, idx);
            }
            out = out.replace("\r\n", "\n");
            while (out.endsWith("\n")) out = out.substring(0, out.length() - 1);
            o.put("ok", true);
            o.put("out", out);
            o.put("code", code);
            o.put("cwd", newCwd);
            o.put("ms", ms);
            o.put("timedOut", timedOut);
            if (timedOut) o.put("error", "O comando passou de " + (TIMEOUT_MS / 1000) + " s e foi interrompido.");
        } catch (Throwable e) {
            try {
                o.put("ok", false);
                o.put("error", "Não foi possível iniciar o Linux: " + e);
                o.put("ms", System.currentTimeMillis() - t0);
            } catch (Exception ignored) {}
        }
        return o.toString();
    }

    private static String fail(JSONObject o, String msg) {
        try { o.put("ok", false); o.put("error", msg); } catch (Exception ignored) {}
        return o.toString();
    }

    // ------------------------------------------------------------ utilidades

    private static String readAll(InputStream in, int max) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            if (total < max) {
                int keep = Math.min(n, max - total);
                bos.write(buf, 0, keep);
            }
            total += n;
        }
        String s = new String(bos.toByteArray(), StandardCharsets.UTF_8);
        if (total > max) s += "\n… (saída cortada em " + (max / 1024) + " KB)";
        return s;
    }

    private static String readText(File f, int max) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            return readAll(in, max);
        }
    }

    private static void writeText(File f, String s) throws IOException {
        File p = f.getParentFile();
        if (p != null && !p.exists()) p.mkdirs();
        try (OutputStream out = new FileOutputStream(f)) {
            out.write(s.getBytes(StandardCharsets.UTF_8));
        }
    }

    private static void chmod(File f, int mode) {
        try { Os.chmod(f.getAbsolutePath(), mode); } catch (Throwable ignored) {}
    }

    /** Copia os servidores DNS do Android para /etc/resolv.conf (usado só se o usuário rodar apk add etc.). */
    private static void writeResolv(Context ctx, File resolv) {
        StringBuilder sb = new StringBuilder();
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getApplicationContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            Network net = cm == null ? null : cm.getActiveNetwork();
            LinkProperties lp = net == null ? null : cm.getLinkProperties(net);
            if (lp != null) {
                for (java.net.InetAddress d : lp.getDnsServers()) {
                    String h = d.getHostAddress();
                    if (h == null) continue;
                    if (h.contains(":")) sb.append("nameserver ").append(h).append('\n');
                    else sb.append("nameserver ").append(h).append('\n');
                }
            }
        } catch (Throwable ignored) {}
        if (sb.length() == 0) sb.append("nameserver 1.1.1.1\n");
        sb.append("nameserver 8.8.8.8\n");
        try { writeText(resolv, sb.toString()); } catch (Exception ignored) {}
    }

    private static long dirSize(File f) {
        if (f == null) return 0;
        if (f.isFile()) return f.length();
        long s = 0;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) s += dirSize(k);
        return s;
    }

    private static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory() && !isSymlink(f)) {
            File[] kids = f.listFiles();
            if (kids != null) for (File k : kids) deleteTree(k);
        }
        f.delete();
    }

    private static boolean isSymlink(File f) {
        try {
            File p = f.getParentFile();
            if (p == null) return false;
            return !f.getCanonicalPath().equals(new File(p.getCanonicalPath(), f.getName()).getPath());
        } catch (Exception e) { return false; }
    }

    // ------------------------------------------------------------ tar.gz

    private static InputStream openAsset(Context ctx, String name) throws IOException {
        AssetManager am = ctx.getAssets();
        try {
            return am.open("linux/" + name);
        } catch (IOException e) {
            // o aapt2 guarda assets .gz sem a extensão (e já descomprimidos): tenta o nome sem .gz
            if (name.endsWith(".gz")) return am.open("linux/" + name.substring(0, name.length() - 3));
            throw e;
        }
    }

    /** Descompacta um .tar.gz (ou .tar) para dest. Formato ustar simples (sem pax com links longos). */
    static void extract(Context ctx, String assetName, File dest, int[] count) throws IOException {
        InputStream raw = new BufferedInputStream(openAsset(ctx, assetName), 1 << 16);
        raw.mark(2);
        int b0 = raw.read(), b1 = raw.read();
        raw.reset();
        InputStream in = (b0 == 0x1f && b1 == 0x8b) ? new GZIPInputStream(raw, 1 << 16) : raw;
        byte[] hdr = new byte[512];
        String longName = null, longLink = null;
        while (true) {
            if (!readFully(in, hdr, 512)) break;
            if (allZero(hdr)) break;
            String name = cstr(hdr, 0, 100);
            long size = octal(hdr, 124, 12);
            char type = (char) (hdr[156] & 0xff);
            String link = cstr(hdr, 157, 100);
            boolean ustar = hdr[257] == 'u' && hdr[258] == 's' && hdr[259] == 't' && hdr[260] == 'a' && hdr[261] == 'r';
            if (ustar) {
                String prefix = cstr(hdr, 345, 155);
                if (!prefix.isEmpty()) name = prefix + "/" + name;
            }
            int mode = (int) octal(hdr, 100, 8);
            if (type == 'L') { longName = new String(readData(in, size), StandardCharsets.UTF_8).trim(); skipPad(in, size); continue; }
            if (type == 'K') { longLink = new String(readData(in, size), StandardCharsets.UTF_8).trim(); skipPad(in, size); continue; }
            if (type == 'x' || type == 'g') { skipData(in, size); continue; }
            if (longName != null) { name = longName; longName = null; }
            if (longLink != null) { link = longLink; longLink = null; }
            name = clean(name);
            if (name.isEmpty() || name.startsWith("..") || name.contains("/../")) { skipData(in, size); continue; }
            File f = new File(dest, name);
            if (type == '5') {
                f.mkdirs();
                if (mode != 0) chmod(f, mode & 07777);
                skipData(in, size);
            } else if (type == '0' || type == 0 || type == '7') {
                File p = f.getParentFile();
                if (p != null && !p.exists()) p.mkdirs();
                long written = copyData(in, f, size);
                skipPad(in, size);
                if (mode != 0) chmod(f, mode & 07777);
                count[0]++; count[1] += (int) Math.min(written, Integer.MAX_VALUE);
            } else if (type == '2') {
                File p = f.getParentFile();
                if (p != null && !p.exists()) p.mkdirs();
                if (f.exists()) deleteTree(f);
                try { Os.symlink(link, f.getAbsolutePath()); } catch (Throwable t) {
                    try { f.delete(); Os.symlink(link, f.getAbsolutePath()); } catch (Throwable t2) {}
                }
                skipData(in, size);
                count[0]++;
            } else if (type == '1') {
                File src = new File(dest, clean(link));
                File p = f.getParentFile();
                if (p != null && !p.exists()) p.mkdirs();
                try {
                    if (f.exists()) f.delete();
                    Os.link(src.getAbsolutePath(), f.getAbsolutePath());
                } catch (Throwable t) {
                    try { copyFile(src, f); } catch (Throwable t2) {}
                }
                skipData(in, size);
                count[0]++;
            } else {
                skipData(in, size);
            }
        }
        try { in.close(); } catch (Exception ignored) {}
    }

    private static String clean(String n) {
        if (n == null) return "";
        n = n.replace('\\', '/');
        while (n.startsWith("./")) n = n.substring(2);
        while (n.startsWith("/")) n = n.substring(1);
        while (n.endsWith("/")) n = n.substring(0, n.length() - 1);
        return n;
    }

    private static boolean readFully(InputStream in, byte[] buf, int len) throws IOException {
        int off = 0;
        while (off < len) {
            int n = in.read(buf, off, len - off);
            if (n < 0) return false;
            off += n;
        }
        return true;
    }

    private static boolean allZero(byte[] b) {
        for (byte x : b) if (x != 0) return false;
        return true;
    }

    private static String cstr(byte[] b, int off, int len) {
        int e = off;
        while (e < off + len && b[e] != 0) e++;
        return new String(b, off, e - off, StandardCharsets.UTF_8);
    }

    private static long octal(byte[] b, int off, int len) {
        long v = 0;
        int i = off;
        while (i < off + len && (b[i] == ' ' || b[i] == 0)) i++;
        for (; i < off + len; i++) {
            int c = b[i] & 0xff;
            if (c < '0' || c > '7') break;
            v = (v << 3) + (c - '0');
        }
        return v;
    }

    private static byte[] readData(InputStream in, long size) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        long left = size;
        while (left > 0) {
            int n = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (n < 0) break;
            bos.write(buf, 0, n);
            left -= n;
        }
        return bos.toByteArray();
    }

    private static long copyData(InputStream in, File f, long size) throws IOException {
        try (OutputStream out = new FileOutputStream(f)) {
            byte[] buf = new byte[1 << 16];
            long total = 0;
            while (total < size) {
                int n = in.read(buf, 0, (int) Math.min(buf.length, size - total));
                if (n <= 0) break;
                out.write(buf, 0, n);
                total += n;
            }
            return total;
        }
    }

    private static void skipData(InputStream in, long size) throws IOException {
        long left = size;
        byte[] buf = new byte[8192];
        while (left > 0) {
            int n = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (n < 0) break;
            left -= n;
        }
        skipPad(in, size);
    }

    /** Pula o preenchimento até o próximo bloco de 512 bytes. */
    private static void skipPad(InputStream in, long size) throws IOException {
        long pad = (512 - (size % 512)) % 512;
        byte[] buf = new byte[512];
        while (pad > 0) {
            int n = in.read(buf, 0, (int) Math.min(buf.length, pad));
            if (n < 0) break;
            pad -= n;
        }
    }

    private static void copyFile(File src, File dst) throws IOException {
        try (InputStream in = new FileInputStream(src); OutputStream out = new FileOutputStream(dst)) {
            byte[] buf = new byte[1 << 16];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        }
    }
}
